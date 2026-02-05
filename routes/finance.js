/**
 * Finance Routes
 */

const express = require('express');
const router = express.Router();
const { isAuthenticated, hasPermission, hasModuleAccess } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { validateInvoice, validateCustomer } = require('../middleware/validation');
const { 
    Invoice, InvoiceLine, Customer, Payment, Account, 
    JournalEntry, Vendor, Product 
} = require('../models');
const { Op } = require('sequelize');
const { sequelize } = require('../config/database');
const { INVOICE_STATUS, PAGINATION } = require('../config/constants');

// Apply module access check to all finance routes
router.use(hasModuleAccess('finance'));

/**
 * GET /finance - Finance dashboard
 */
router.get('/', isAuthenticated, asyncHandler(async (req, res) => {
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const [
        totalReceivables,
        totalPayables,
        monthlyRevenue,
        pendingInvoices,
        overdueInvoices
    ] = await Promise.all([
        Invoice.sum('balanceAmount', { 
            where: { status: { [Op.in]: ['pending', 'sent', 'partially_paid', 'overdue'] } }
        }) || 0,
        0, // TODO: Bills model
        Invoice.sum('totalAmount', {
            where: {
                status: 'paid',
                paidAt: { [Op.gte]: startOfMonth }
            }
        }) || 0,
        Invoice.count({ where: { status: { [Op.in]: ['pending', 'sent'] } } }),
        Invoice.count({ where: { status: 'overdue' } })
    ]);

    res.render('finance/index', {
        title: 'Finance',
        stats: {
            totalReceivables,
            totalPayables,
            monthlyRevenue,
            pendingInvoices,
            overdueInvoices
        },
        layout: 'layouts/main'
    });
}));

// ==========================================
// INVOICES
// ==========================================

/**
 * GET /finance/invoices - List invoices
 */
router.get('/invoices', isAuthenticated, asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || PAGINATION.DEFAULT_PAGE_SIZE;
    const offset = (page - 1) * limit;
    const status = req.query.status || '';
    const search = req.query.search || '';

    const where = {};
    
    if (status) {
        where.status = status;
    }
    
    if (search) {
        where[Op.or] = [
            { invoiceNumber: { [Op.iLike]: `%${search}%` } }
        ];
    }

    const { count, rows: invoices } = await Invoice.findAndCountAll({
        where,
        include: [{ model: Customer, as: 'customer' }],
        limit,
        offset,
        order: [['createdAt', 'DESC']]
    });

    const totalPages = Math.ceil(count / limit);
    const overdueCount = await Invoice.count({ where: { status: 'overdue' } });

    res.render('finance/invoices/list', {
        title: 'Invoices',
        invoices,
        currentPage: page,
        totalPages,
        totalCount: count,
        query: { status, search },
        overdueCount,
        statuses: Object.values(INVOICE_STATUS),
        layout: 'layouts/main'
    });
}));

/**
 * GET /finance/invoices/new - New invoice form
 */
router.get('/invoices/new', isAuthenticated, hasPermission('finance.create'), asyncHandler(async (req, res) => {
    const customers = await Customer.findAll({ 
        where: { isActive: true },
        order: [['name', 'ASC']]
    });
    
    const products = await Product.findAll({ 
        where: { isActive: true },
        order: [['name', 'ASC']]
    });

    res.render('finance/invoices/form', {
        title: 'Create Invoice',
        invoice: null,
        customers,
        products,
        layout: 'layouts/main'
    });
}));

/**
 * POST /finance/invoices - Create invoice
 */
router.post('/invoices', isAuthenticated, hasPermission('finance.create'), validateInvoice, asyncHandler(async (req, res) => {
    const { customerId, invoiceDate, dueDate, notes, termsAndConditions, items } = req.body;

    const transaction = await sequelize.transaction();

    try {
        // Parse items
        const lineItems = JSON.parse(items);

        // Calculate totals
        let subtotal = 0;
        let totalTax = 0;

        lineItems.forEach(item => {
            const amount = parseFloat(item.quantity) * parseFloat(item.unitPrice);
            const discount = amount * (parseFloat(item.discountPercent || 0) / 100);
            const taxable = amount - discount;
            const tax = taxable * (parseFloat(item.gstRate || 18) / 100);
            
            subtotal += taxable;
            totalTax += tax;
        });

        const totalAmount = subtotal + totalTax;

        // Create invoice
        const invoice = await Invoice.create({
            customerId,
            invoiceDate,
            dueDate,
            subtotal,
            taxableAmount: subtotal,
            totalTax,
            totalAmount,
            balanceAmount: totalAmount,
            notes,
            termsAndConditions,
            status: 'draft',
            createdById: req.user.id
        }, { transaction });

        // Create invoice lines
        for (let i = 0; i < lineItems.length; i++) {
            const item = lineItems[i];
            const amount = parseFloat(item.quantity) * parseFloat(item.unitPrice);
            const discount = amount * (parseFloat(item.discountPercent || 0) / 100);
            const taxable = amount - discount;
            const gstRate = parseFloat(item.gstRate || 18);
            const taxAmount = taxable * (gstRate / 100);

            await InvoiceLine.create({
                invoiceId: invoice.id,
                productId: item.productId || null,
                description: item.description,
                quantity: item.quantity,
                unit: item.unit || 'PCS',
                unitPrice: item.unitPrice,
                discountPercent: item.discountPercent || 0,
                discountAmount: discount,
                taxableAmount: taxable,
                gstRate,
                cgstAmount: taxAmount / 2,
                sgstAmount: taxAmount / 2,
                totalAmount: taxable + taxAmount,
                hsnCode: item.hsnCode || '',
                sortOrder: i
            }, { transaction });
        }

        await transaction.commit();

        req.flash('success', 'Invoice created successfully');
        res.redirect(`/finance/invoices/${invoice.id}`);
    } catch (error) {
        await transaction.rollback();
        throw error;
    }
}));

/**
 * GET /finance/invoices/:id - View invoice
 */
router.get('/invoices/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const invoice = await Invoice.findByPk(req.params.id, {
        include: [
            { model: Customer, as: 'customer' },
            { 
                model: InvoiceLine, 
                as: 'lines',
                include: [{ model: Product, as: 'product' }]
            },
            { model: Payment, as: 'payments' }
        ]
    });

    if (!invoice) {
        req.flash('error', 'Invoice not found');
        return res.redirect('/finance/invoices');
    }

    res.render('finance/invoices/view', {
        title: `Invoice ${invoice.invoiceNumber}`,
        invoice,
        layout: 'layouts/main'
    });
}));

/**
 * GET /finance/invoices/:id/edit - Edit invoice form
 */
router.get('/invoices/:id/edit', isAuthenticated, hasPermission('finance.edit'), asyncHandler(async (req, res) => {
    const invoice = await Invoice.findByPk(req.params.id, {
        include: [
            { model: Customer, as: 'customer' },
            { model: InvoiceLine, as: 'lines' }
        ]
    });

    if (!invoice) {
        req.flash('error', 'Invoice not found');
        return res.redirect('/finance/invoices');
    }

    if (invoice.status !== 'draft') {
        req.flash('error', 'Only draft invoices can be edited');
        return res.redirect(`/finance/invoices/${invoice.id}`);
    }

    const customers = await Customer.findAll({ 
        where: { isActive: true },
        order: [['name', 'ASC']]
    });
    
    const products = await Product.findAll({ 
        where: { isActive: true },
        order: [['name', 'ASC']]
    });

    res.render('finance/invoices/form', {
        title: `Edit Invoice ${invoice.invoiceNumber}`,
        invoice,
        customers,
        products,
        layout: 'layouts/main'
    });
}));

/**
 * POST /finance/invoices/:id/send - Send invoice
 */
router.post('/invoices/:id/send', isAuthenticated, hasPermission('finance.edit'), asyncHandler(async (req, res) => {
    const invoice = await Invoice.findByPk(req.params.id, {
        include: [{ model: Customer, as: 'customer' }]
    });

    if (!invoice) {
        return res.status(404).json({ success: false, message: 'Invoice not found' });
    }

    await invoice.update({
        status: 'sent',
        sentAt: new Date()
    });

    // TODO: Send email to customer

    req.flash('success', 'Invoice sent successfully');
    res.redirect(`/finance/invoices/${invoice.id}`);
}));

/**
 * DELETE /finance/invoices/:id - Delete invoice
 */
router.delete('/invoices/:id', isAuthenticated, hasPermission('finance.delete'), asyncHandler(async (req, res) => {
    const invoice = await Invoice.findByPk(req.params.id);

    if (!invoice) {
        return res.status(404).json({ success: false, message: 'Invoice not found' });
    }

    if (invoice.status !== 'draft') {
        return res.status(400).json({ success: false, message: 'Only draft invoices can be deleted' });
    }

    await invoice.destroy();

    if (req.xhr) {
        return res.json({ success: true, message: 'Invoice deleted successfully' });
    }

    req.flash('success', 'Invoice deleted successfully');
    res.redirect('/finance/invoices');
}));

// ==========================================
// CUSTOMERS
// ==========================================

/**
 * GET /finance/customers - List customers
 */
router.get('/customers', isAuthenticated, asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || PAGINATION.DEFAULT_PAGE_SIZE;
    const offset = (page - 1) * limit;
    const search = req.query.search || '';

    const where = { isActive: true };
    
    if (search) {
        where[Op.or] = [
            { name: { [Op.iLike]: `%${search}%` } },
            { email: { [Op.iLike]: `%${search}%` } },
            { customerNumber: { [Op.iLike]: `%${search}%` } }
        ];
    }

    const { count, rows: customers } = await Customer.findAndCountAll({
        where,
        limit,
        offset,
        order: [['name', 'ASC']]
    });

    const totalPages = Math.ceil(count / limit);

    res.render('finance/customers/list', {
        title: 'Customers',
        customers,
        currentPage: page,
        totalPages,
        totalCount: count,
        query: { search },
        layout: 'layouts/main'
    });
}));

/**
 * GET /finance/customers/new - New customer form
 */
router.get('/customers/new', isAuthenticated, hasPermission('finance.create'), (req, res) => {
    res.render('finance/customers/form', {
        title: 'Add Customer',
        customer: null,
        layout: 'layouts/main'
    });
});

/**
 * POST /finance/customers - Create customer
 */
router.post('/customers', isAuthenticated, hasPermission('finance.create'), validateCustomer, asyncHandler(async (req, res) => {
    const customer = await Customer.create(req.body);
    
    req.flash('success', 'Customer created successfully');
    res.redirect(`/finance/customers/${customer.id}`);
}));

/**
 * GET /finance/customers/:id - View customer
 */
router.get('/customers/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const customer = await Customer.findByPk(req.params.id, {
        include: [
            { model: Invoice, as: 'invoices', limit: 10, order: [['createdAt', 'DESC']] }
        ]
    });

    if (!customer) {
        req.flash('error', 'Customer not found');
        return res.redirect('/finance/customers');
    }

    res.render('finance/customers/view', {
        title: customer.name,
        customer,
        layout: 'layouts/main'
    });
}));

/**
 * GET /finance/customers/:id/edit - Edit customer form
 */
router.get('/customers/:id/edit', isAuthenticated, hasPermission('finance.edit'), asyncHandler(async (req, res) => {
    const customer = await Customer.findByPk(req.params.id);

    if (!customer) {
        req.flash('error', 'Customer not found');
        return res.redirect('/finance/customers');
    }

    res.render('finance/customers/form', {
        title: `Edit ${customer.name}`,
        customer,
        layout: 'layouts/main'
    });
}));

/**
 * PUT /finance/customers/:id - Update customer
 */
router.put('/customers/:id', isAuthenticated, hasPermission('finance.edit'), validateCustomer, asyncHandler(async (req, res) => {
    const customer = await Customer.findByPk(req.params.id);

    if (!customer) {
        req.flash('error', 'Customer not found');
        return res.redirect('/finance/customers');
    }

    await customer.update(req.body);
    
    req.flash('success', 'Customer updated successfully');
    res.redirect(`/finance/customers/${customer.id}`);
}));

/**
 * DELETE /finance/customers/:id - Delete customer
 */
router.delete('/customers/:id', isAuthenticated, hasPermission('finance.delete'), asyncHandler(async (req, res) => {
    const customer = await Customer.findByPk(req.params.id);

    if (!customer) {
        return res.status(404).json({ success: false, message: 'Customer not found' });
    }

    // Soft delete - just deactivate
    await customer.update({ isActive: false });

    if (req.xhr) {
        return res.json({ success: true, message: 'Customer deleted successfully' });
    }

    req.flash('success', 'Customer deleted successfully');
    res.redirect('/finance/customers');
}));

// ==========================================
// PAYMENTS
// ==========================================

/**
 * GET /finance/payments - List payments
 */
router.get('/payments', isAuthenticated, asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || PAGINATION.DEFAULT_PAGE_SIZE;
    const offset = (page - 1) * limit;

    const { count, rows: payments } = await Payment.findAndCountAll({
        include: [
            { model: Invoice, as: 'invoice', include: [{ model: Customer, as: 'customer' }] }
        ],
        limit,
        offset,
        order: [['paymentDate', 'DESC']]
    });

    const totalPages = Math.ceil(count / limit);

    res.render('finance/payments/list', {
        title: 'Payments',
        payments,
        currentPage: page,
        totalPages,
        totalCount: count,
        layout: 'layouts/main'
    });
}));

/**
 * GET /finance/payments/new - Record payment form
 */
router.get('/payments/new', isAuthenticated, hasPermission('finance.create'), asyncHandler(async (req, res) => {
    const invoiceId = req.query.invoiceId;
    
    const invoices = await Invoice.findAll({
        where: { 
            status: { [Op.in]: ['pending', 'sent', 'partially_paid', 'overdue'] }
        },
        include: [{ model: Customer, as: 'customer' }],
        order: [['invoiceNumber', 'DESC']]
    });

    res.render('finance/payments/form', {
        title: 'Record Payment',
        invoices,
        selectedInvoiceId: invoiceId,
        layout: 'layouts/main'
    });
}));

/**
 * POST /finance/payments - Record payment
 */
router.post('/payments', isAuthenticated, hasPermission('finance.create'), asyncHandler(async (req, res) => {
    const { invoiceId, amount, paymentDate, paymentMethod, referenceNumber, notes } = req.body;

    const invoice = await Invoice.findByPk(invoiceId);

    if (!invoice) {
        return res.status(404).json({ success: false, message: 'Invoice not found' });
    }

    const transaction = await sequelize.transaction();

    try {
        // Create payment record
        const payment = await Payment.create({
            paymentType: 'received',
            customerId: invoice.customerId,
            invoiceId,
            amount,
            paymentDate,
            paymentMethod,
            referenceNumber,
            notes,
            status: 'completed',
            createdById: req.user.id
        }, { transaction });

        // Update invoice
        const newPaidAmount = parseFloat(invoice.paidAmount) + parseFloat(amount);
        const newBalance = parseFloat(invoice.totalAmount) - newPaidAmount;
        
        let newStatus = invoice.status;
        if (newBalance <= 0) {
            newStatus = 'paid';
        } else if (newPaidAmount > 0) {
            newStatus = 'partially_paid';
        }

        await invoice.update({
            paidAmount: newPaidAmount,
            balanceAmount: Math.max(0, newBalance),
            status: newStatus,
            paidAt: newStatus === 'paid' ? new Date() : null
        }, { transaction });

        await transaction.commit();

        req.flash('success', 'Payment recorded successfully');
        res.redirect(`/finance/invoices/${invoiceId}`);
    } catch (error) {
        await transaction.rollback();
        throw error;
    }
}));

// ==========================================
// VENDORS
// ==========================================

/**
 * GET /finance/vendors - List vendors
 */
router.get('/vendors', isAuthenticated, asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || PAGINATION.DEFAULT_PAGE_SIZE;
    const offset = (page - 1) * limit;
    const search = req.query.search || '';

    const where = { isActive: true };
    
    if (search) {
        where[Op.or] = [
            { name: { [Op.iLike]: `%${search}%` } },
            { email: { [Op.iLike]: `%${search}%` } },
            { vendorNumber: { [Op.iLike]: `%${search}%` } }
        ];
    }

    const { count, rows: vendors } = await Vendor.findAndCountAll({
        where,
        limit,
        offset,
        order: [['name', 'ASC']]
    });

    const totalPages = Math.ceil(count / limit);

    res.render('finance/vendors/list', {
        title: 'Vendors',
        vendors,
        currentPage: page,
        totalPages,
        totalCount: count,
        query: { search },
        layout: 'layouts/main'
    });
}));

/**
 * GET /finance/vendors/new - New vendor form
 */
router.get('/vendors/new', isAuthenticated, hasPermission('finance.create'), (req, res) => {
    res.render('finance/vendors/form', {
        title: 'Add Vendor',
        vendor: null,
        layout: 'layouts/main'
    });
});

/**
 * POST /finance/vendors - Create vendor
 */
router.post('/vendors', isAuthenticated, hasPermission('finance.create'), asyncHandler(async (req, res) => {
    const vendor = await Vendor.create(req.body);
    
    req.flash('success', 'Vendor created successfully');
    res.redirect(`/finance/vendors/${vendor.id}`);
}));

/**
 * GET /finance/vendors/:id - View vendor
 */
router.get('/vendors/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const vendor = await Vendor.findByPk(req.params.id);

    if (!vendor) {
        req.flash('error', 'Vendor not found');
        return res.redirect('/finance/vendors');
    }

    res.render('finance/vendors/view', {
        title: vendor.name,
        vendor,
        layout: 'layouts/main'
    });
}));

/**
 * GET /finance/vendors/:id/edit - Edit vendor form
 */
router.get('/vendors/:id/edit', isAuthenticated, hasPermission('finance.edit'), asyncHandler(async (req, res) => {
    const vendor = await Vendor.findByPk(req.params.id);

    if (!vendor) {
        req.flash('error', 'Vendor not found');
        return res.redirect('/finance/vendors');
    }

    res.render('finance/vendors/form', {
        title: `Edit ${vendor.name}`,
        vendor,
        layout: 'layouts/main'
    });
}));

/**
 * PUT /finance/vendors/:id - Update vendor
 */
router.put('/vendors/:id', isAuthenticated, hasPermission('finance.edit'), asyncHandler(async (req, res) => {
    const vendor = await Vendor.findByPk(req.params.id);

    if (!vendor) {
        req.flash('error', 'Vendor not found');
        return res.redirect('/finance/vendors');
    }

    await vendor.update(req.body);
    
    req.flash('success', 'Vendor updated successfully');
    res.redirect(`/finance/vendors/${vendor.id}`);
}));

// ==========================================
// CHART OF ACCOUNTS
// ==========================================

/**
 * GET /finance/accounts - Chart of accounts
 */
router.get('/accounts', isAuthenticated, asyncHandler(async (req, res) => {
    const accounts = await Account.findAll({
        where: { isActive: true },
        order: [['accountNumber', 'ASC']]
    });

    res.render('finance/accounts/list', {
        title: 'Chart of Accounts',
        accounts,
        layout: 'layouts/main'
    });
}));

/**
 * GET /finance/journal - General Ledger / Journal Entries
 */
router.get('/journal', isAuthenticated, asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = 50; 
    const offset = (page - 1) * limit;

    const { count, rows: entries } = await JournalEntry.findAndCountAll({
        limit, offset,
        order: [['entryDate', 'DESC']]
    });

    res.render('finance/journal/list', {
        title: 'General Ledger',
        entries,
        currentPage: page,
        totalPages: Math.ceil(count / limit),
        totalCount: count,
        layout: 'layouts/main'
    });
}));

// ==========================================
// PDF & REPORTS
// ==========================================

const pdfService = require('../services/pdfService');
const excelService = require('../services/excelService');

/**
 * GET /finance/invoices/:id/pdf - Download invoice as PDF
 */
router.get('/invoices/:id/pdf', isAuthenticated, asyncHandler(async (req, res) => {
    const invoice = await Invoice.findByPk(req.params.id, {
        include: [
            { model: Customer, as: 'customer' },
            { model: InvoiceLine, as: 'lines', include: [{ model: Product, as: 'product' }] }
        ]
    });

    if (!invoice) {
        req.flash('error', 'Invoice not found');
        return res.redirect('/finance/invoices');
    }

    const { filename, filepath } = await pdfService.generateInvoice(invoice, invoice.customer);
    res.download(filepath, filename);
}));

/**
 * GET /finance/reports - Reports dashboard
 */
router.get('/reports', isAuthenticated, asyncHandler(async (req, res) => {
    res.render('finance/reports/index', {
        title: 'Financial Reports',
        layout: 'layouts/main'
    });
}));

/**
 * GET /finance/reports/pl - Profit & Loss report
 */
router.get('/reports/pl', isAuthenticated, asyncHandler(async (req, res) => {
    const startDate = req.query.start || new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0];
    const endDate = req.query.end || new Date().toISOString().split('T')[0];

    // Calculate income from paid invoices
    const income = await Invoice.findAll({
        where: {
            status: 'paid',
            invoiceDate: { [Op.between]: [startDate, endDate] }
        },
        attributes: [[sequelize.fn('SUM', sequelize.col('totalAmount')), 'total']]
    });

    const totalIncome = income[0]?.dataValues?.total || 0;
    const totalExpenses = 0; // TODO: from expenses/bills
    const netProfit = totalIncome - totalExpenses;

    if (req.query.format === 'pdf') {
        const { filename, filepath } = await pdfService.generateFinancialReport('pl', {
            income: [{ description: 'Sales Revenue', amount: totalIncome }],
            expenses: [],
            totalIncome, totalExpenses, netProfit
        }, { start: startDate, end: endDate });
        return res.download(filepath, filename);
    }

    res.render('finance/reports/pl', {
        title: 'Profit & Loss Statement',
        startDate, endDate, totalIncome, totalExpenses, netProfit,
        layout: 'layouts/main'
    });
}));

/**
 * GET /finance/reports/receivables - Accounts Receivable
 */
router.get('/reports/receivables', isAuthenticated, asyncHandler(async (req, res) => {
    const receivables = await Invoice.findAll({
        where: { status: { [Op.in]: ['pending', 'sent', 'overdue', 'partially_paid'] } },
        include: [{ model: Customer, as: 'customer' }],
        order: [['dueDate', 'ASC']]
    });

    const totalReceivable = receivables.reduce((sum, inv) => sum + (inv.balanceAmount || 0), 0);

    res.render('finance/reports/receivables', {
        title: 'Accounts Receivable',
        receivables, totalReceivable,
        layout: 'layouts/main'
    });
}));

/**
 * GET /finance/export/invoices - Export invoices to Excel
 */
router.get('/export/invoices', isAuthenticated, asyncHandler(async (req, res) => {
    const startDate = req.query.start || new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0];
    const endDate = req.query.end || new Date().toISOString().split('T')[0];

    const invoices = await Invoice.findAll({
        where: { invoiceDate: { [Op.between]: [startDate, endDate] } },
        include: [{ model: Customer, as: 'customer' }],
        order: [['invoiceDate', 'DESC']]
    });

    const data = invoices.map(inv => ({
        invoiceNumber: inv.invoiceNumber,
        date: new Date(inv.invoiceDate).toLocaleDateString('en-IN'),
        customer: inv.customer?.name || 'N/A',
        subtotal: inv.subtotal,
        tax: inv.taxAmount,
        total: inv.totalAmount,
        status: inv.status
    }));

    const { filename, filepath } = await excelService.generateReport(data, {
        title: `Invoices (${startDate} to ${endDate})`,
        sheetName: 'Invoices',
        columns: [
            { header: 'Invoice #', key: 'invoiceNumber', width: 15 },
            { header: 'Date', key: 'date', width: 12 },
            { header: 'Customer', key: 'customer', width: 30 },
            { header: 'Subtotal', key: 'subtotal', width: 12 },
            { header: 'Tax', key: 'tax', width: 12 },
            { header: 'Total', key: 'total', width: 15 },
            { header: 'Status', key: 'status', width: 12 }
        ],
        filename: 'invoices_export'
    });

    res.download(filepath, filename);
}));

// ==========================================
// E-INVOICE & E-WAY BILL (Redirect to official portals)
// ==========================================

/**
 * GET /finance/e-invoice - Redirect to GST E-Invoice Portal
 */
router.get('/e-invoice', isAuthenticated, (req, res) => {
    res.redirect('https://einvoice1.gst.gov.in');
});

/**
 * GET /finance/e-waybill - Redirect to E-Way Bill Portal
 */
router.get('/e-waybill', isAuthenticated, (req, res) => {
    res.redirect('https://ewaybillgst.gov.in');
});

// ==========================================
// DOCUMENT TEMPLATES
// ==========================================

/**
 * GET /finance/invoices/:id/pdf - Generate Tax Invoice PDF
 */
router.get('/invoices/:id/pdf', isAuthenticated, asyncHandler(async (req, res) => {
    const DocumentTemplateService = require('../services/documentTemplateService');
    
    const invoice = await Invoice.findByPk(req.params.id, {
        include: [
            { model: Customer, as: 'customer' },
            { model: InvoiceLine, as: 'lines' }
        ]
    });

    if (!invoice) {
        req.flash('error', 'Invoice not found');
        return res.redirect('/finance/invoices');
    }

    const company = {
        name: 'OPEN ERP',
        address: 'Your Company Address',
        gstin: 'XX XXXXX XXXXX X XXX',
        phone: 'XXXX XXX XXX',
        email: 'info@openerp.com',
        bankName: 'Your Bank',
        accountNo: 'XXXXXXXXXXXX',
        ifsc: 'XXXXXXX'
    };

    const { filename, filepath } = await DocumentTemplateService.generateTaxInvoice(
        invoice,
        invoice.customer,
        company,
        invoice.lines
    );

    res.download(filepath, filename);
}));

module.exports = router;


