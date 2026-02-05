/**
 * Sales Routes
 */

const express = require('express');
const router = express.Router();
const { isAuthenticated, hasPermission, hasModuleAccess } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { 
    Customer, Lead, Opportunity, SalesOrder, SalesOrderLine, Product 
} = require('../models');
const { Op } = require('sequelize');
const { sequelize } = require('../config/database');
const { LEAD_STATUS, SO_STATUS, PAGINATION } = require('../config/constants');

// Apply module access check
router.use(hasModuleAccess('sales'));

/**
 * GET /sales - Sales dashboard
 */
router.get('/', isAuthenticated, asyncHandler(async (req, res) => {
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const [
        totalLeads,
        newLeads,
        openOpportunities,
        monthlyOrders,
        monthlyRevenue
    ] = await Promise.all([
        Lead.count(),
        Lead.count({ where: { status: 'new' } }),
        Opportunity.count({ 
            where: { stage: { [Op.notIn]: ['closed_won', 'closed_lost'] } }
        }),
        SalesOrder.count({
            where: { createdAt: { [Op.gte]: startOfMonth } }
        }),
        SalesOrder.sum('totalAmount', {
            where: { 
                status: 'delivered',
                deliveredAt: { [Op.gte]: startOfMonth }
            }
        }) || 0
    ]);

    res.render('sales/index', {
        title: 'Sales',
        stats: {
            totalLeads,
            newLeads,
            openOpportunities,
            monthlyOrders,
            monthlyRevenue
        },
        layout: 'layouts/main'
    });
}));

// ==========================================
// LEADS
// ==========================================

/**
 * GET /sales/leads - List leads
 */
router.get('/leads', isAuthenticated, asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || PAGINATION.DEFAULT_PAGE_SIZE;
    const offset = (page - 1) * limit;
    const status = req.query.status || '';
    const search = req.query.search || '';

    const where = {};
    if (status) where.status = status;
    if (search) {
        where[Op.or] = [
            { firstName: { [Op.iLike]: `%${search}%` } },
            { lastName: { [Op.iLike]: `%${search}%` } },
            { email: { [Op.iLike]: `%${search}%` } },
            { company: { [Op.iLike]: `%${search}%` } }
        ];
    }

    const { count, rows: leads } = await Lead.findAndCountAll({
        where,
        limit,
        offset,
        order: [['createdAt', 'DESC']]
    });

    const totalPages = Math.ceil(count / limit);

    res.render('sales/leads/list', {
        title: 'Leads',
        leads,
        currentPage: page,
        totalPages,
        totalCount: count,
        status,
        search,
        statuses: Object.values(LEAD_STATUS),
        layout: 'layouts/main'
    });
}));

/**
 * GET /sales/leads/new - New lead form
 */
router.get('/leads/new', isAuthenticated, hasPermission('sales.create'), (req, res) => {
    res.render('sales/leads/form', {
        title: 'Add Lead',
        lead: null,
        layout: 'layouts/main'
    });
});

/**
 * POST /sales/leads - Create lead
 */
router.post('/leads', isAuthenticated, hasPermission('sales.create'), asyncHandler(async (req, res) => {
    const lead = await Lead.create({
        ...req.body,
        createdById: req.user.id
    });
    
    req.flash('success', 'Lead created successfully');
    res.redirect(`/sales/leads/${lead.id}`);
}));

/**
 * GET /sales/leads/:id - View lead
 */
router.get('/leads/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const lead = await Lead.findByPk(req.params.id, {
        include: [
            { model: Customer, as: 'convertedCustomer' },
            { model: Opportunity, as: 'opportunity' }
        ]
    });

    if (!lead) {
        req.flash('error', 'Lead not found');
        return res.redirect('/sales/leads');
    }

    res.render('sales/leads/view', {
        title: `${lead.firstName} ${lead.lastName}`,
        lead,
        layout: 'layouts/main'
    });
}));

/**
 * GET /sales/leads/:id/edit - Edit lead form
 */
router.get('/leads/:id/edit', isAuthenticated, hasPermission('sales.edit'), asyncHandler(async (req, res) => {
    const lead = await Lead.findByPk(req.params.id);

    if (!lead) {
        req.flash('error', 'Lead not found');
        return res.redirect('/sales/leads');
    }

    res.render('sales/leads/form', {
        title: `Edit Lead - ${lead.firstName}`,
        lead,
        layout: 'layouts/main'
    });
}));

/**
 * PUT /sales/leads/:id - Update lead
 */
router.put('/leads/:id', isAuthenticated, hasPermission('sales.edit'), asyncHandler(async (req, res) => {
    const lead = await Lead.findByPk(req.params.id);

    if (!lead) {
        req.flash('error', 'Lead not found');
        return res.redirect('/sales/leads');
    }

    await lead.update(req.body);
    
    req.flash('success', 'Lead updated successfully');
    res.redirect(`/sales/leads/${lead.id}`);
}));

/**
 * POST /sales/leads/:id/convert - Convert lead to customer
 */
router.post('/leads/:id/convert', isAuthenticated, hasPermission('sales.edit'), asyncHandler(async (req, res) => {
    const lead = await Lead.findByPk(req.params.id);

    if (!lead) {
        return res.status(404).json({ success: false, message: 'Lead not found' });
    }

    const transaction = await sequelize.transaction();

    try {
        // Create customer from lead
        const customer = await Customer.create({
            name: lead.company || `${lead.firstName} ${lead.lastName}`,
            email: lead.email,
            phone: lead.phone,
            mobile: lead.mobile,
            billingAddress: lead.address,
            billingCity: lead.city,
            billingState: lead.state,
            billingPostalCode: lead.postalCode,
            billingCountry: lead.country
        }, { transaction });

        // Update lead
        await lead.update({
            status: 'won',
            convertedCustomerId: customer.id,
            convertedAt: new Date()
        }, { transaction });

        // Create opportunity if estimatedValue exists
        if (lead.estimatedValue > 0) {
            await Opportunity.create({
                name: `${customer.name} - Initial Opportunity`,
                leadId: lead.id,
                customerId: customer.id,
                amount: lead.estimatedValue,
                stage: 'closed_won',
                closedAt: new Date(),
                createdById: req.user.id
            }, { transaction });
        }

        await transaction.commit();

        req.flash('success', 'Lead converted to customer successfully');
        res.redirect(`/finance/customers/${customer.id}`);
    } catch (error) {
        await transaction.rollback();
        throw error;
    }
}));

// ==========================================
// OPPORTUNITIES
// ==========================================

/**
 * GET /sales/opportunities - List opportunities
 */
router.get('/opportunities', isAuthenticated, asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || PAGINATION.DEFAULT_PAGE_SIZE;
    const offset = (page - 1) * limit;
    const stage = req.query.stage || '';

    const where = {};
    if (stage) where.stage = stage;

    const { count, rows: opportunities } = await Opportunity.findAndCountAll({
        where,
        include: [
            { model: Customer, as: 'customer' },
            { model: Lead, as: 'lead' }
        ],
        limit,
        offset,
        order: [['expectedCloseDate', 'ASC']]
    });

    const totalPages = Math.ceil(count / limit);

    // Pipeline data for visualization
    const pipeline = await Opportunity.findAll({
        attributes: [
            'stage',
            [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
            [sequelize.fn('SUM', sequelize.col('amount')), 'total']
        ],
        group: ['stage']
    });

    res.render('sales/opportunities/list', {
        title: 'Opportunities',
        opportunities,
        pipeline,
        currentPage: page,
        totalPages,
        totalCount: count,
        stage,
        layout: 'layouts/main'
    });
}));

/**
 * GET /sales/opportunities/new - New opportunity form
 */
router.get('/opportunities/new', isAuthenticated, hasPermission('sales.create'), asyncHandler(async (req, res) => {
    const customers = await Customer.findAll({
        where: { isActive: true },
        order: [['name', 'ASC']]
    });

    res.render('sales/opportunities/form', {
        title: 'Add Opportunity',
        opportunity: null,
        customers,
        layout: 'layouts/main'
    });
}));

/**
 * POST /sales/opportunities - Create opportunity
 */
router.post('/opportunities', isAuthenticated, hasPermission('sales.create'), asyncHandler(async (req, res) => {
    const opportunity = await Opportunity.create({
        ...req.body,
        createdById: req.user.id
    });
    
    req.flash('success', 'Opportunity created successfully');
    res.redirect(`/sales/opportunities/${opportunity.id}`);
}));

/**
 * GET /sales/opportunities/:id - View opportunity
 */
router.get('/opportunities/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const opportunity = await Opportunity.findByPk(req.params.id, {
        include: [
            { model: Customer, as: 'customer' },
            { model: Lead, as: 'lead' }
        ]
    });

    if (!opportunity) {
        req.flash('error', 'Opportunity not found');
        return res.redirect('/sales/opportunities');
    }

    res.render('sales/opportunities/view', {
        title: opportunity.name,
        opportunity,
        layout: 'layouts/main'
    });
}));

// ==========================================
// SALES ORDERS
// ==========================================

/**
 * GET /sales/orders - List sales orders
 */
router.get('/orders', isAuthenticated, asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || PAGINATION.DEFAULT_PAGE_SIZE;
    const offset = (page - 1) * limit;
    const status = req.query.status || '';

    const where = {};
    if (status) where.status = status;

    const { count, rows: orders } = await SalesOrder.findAndCountAll({
        where,
        include: [{ model: Customer, as: 'customer' }],
        limit,
        offset,
        order: [['createdAt', 'DESC']]
    });

    const totalPages = Math.ceil(count / limit);

    res.render('sales/orders/list', {
        title: 'Sales Orders',
        orders,
        currentPage: page,
        totalPages,
        totalCount: count,
        status,
        statuses: Object.values(SO_STATUS),
        layout: 'layouts/main'
    });
}));

/**
 * GET /sales/orders/new - New order form
 */
router.get('/orders/new', isAuthenticated, hasPermission('sales.create'), asyncHandler(async (req, res) => {
    const customers = await Customer.findAll({
        where: { isActive: true },
        order: [['name', 'ASC']]
    });

    const products = await Product.findAll({
        where: { isActive: true },
        order: [['name', 'ASC']]
    });

    res.render('sales/orders/form', {
        title: 'Create Sales Order',
        order: null,
        customers,
        products,
        layout: 'layouts/main'
    });
}));

/**
 * POST /sales/orders - Create sales order
 */
router.post('/orders', isAuthenticated, hasPermission('sales.create'), asyncHandler(async (req, res) => {
    const { customerId, orderDate, expectedDeliveryDate, notes, items } = req.body;

    const transaction = await sequelize.transaction();

    try {
        const lineItems = JSON.parse(items);

        let subtotal = 0;
        let totalTax = 0;

        lineItems.forEach(item => {
            const amount = parseFloat(item.quantity) * parseFloat(item.unitPrice);
            const discount = amount * (parseFloat(item.discountPercent || 0) / 100);
            const taxable = amount - discount;
            const tax = taxable * (parseFloat(item.taxRate || 18) / 100);
            subtotal += taxable;
            totalTax += tax;
        });

        const order = await SalesOrder.create({
            customerId,
            orderDate,
            expectedDeliveryDate,
            subtotal,
            taxAmount: totalTax,
            totalAmount: subtotal + totalTax,
            notes,
            status: 'draft',
            createdById: req.user.id
        }, { transaction });

        for (let i = 0; i < lineItems.length; i++) {
            const item = lineItems[i];
            const amount = parseFloat(item.quantity) * parseFloat(item.unitPrice);
            const discount = amount * (parseFloat(item.discountPercent || 0) / 100);
            const taxable = amount - discount;
            const tax = taxable * (parseFloat(item.taxRate || 18) / 100);

            await SalesOrderLine.create({
                salesOrderId: order.id,
                productId: item.productId,
                description: item.description || '',
                quantity: item.quantity,
                unit: item.unit || 'PCS',
                unitPrice: item.unitPrice,
                discountPercent: item.discountPercent || 0,
                taxRate: item.taxRate || 18,
                taxAmount: tax,
                totalAmount: taxable + tax,
                sortOrder: i
            }, { transaction });
        }

        await transaction.commit();

        req.flash('success', 'Sales order created successfully');
        res.redirect(`/sales/orders/${order.id}`);
    } catch (error) {
        await transaction.rollback();
        throw error;
    }
}));

/**
 * GET /sales/orders/:id - View sales order
 */
router.get('/orders/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const order = await SalesOrder.findByPk(req.params.id, {
        include: [
            { model: Customer, as: 'customer' },
            { 
                model: SalesOrderLine, 
                as: 'lines',
                include: [{ model: Product, as: 'product' }]
            }
        ]
    });

    if (!order) {
        req.flash('error', 'Order not found');
        return res.redirect('/sales/orders');
    }

    res.render('sales/orders/view', {
        title: `Order ${order.orderNumber}`,
        order,
        layout: 'layouts/main'
    });
}));

/**
 * POST /sales/orders/:id/confirm - Confirm order
 */
router.post('/orders/:id/confirm', isAuthenticated, hasPermission('sales.edit'), asyncHandler(async (req, res) => {
    const order = await SalesOrder.findByPk(req.params.id);

    if (!order) {
        return res.status(404).json({ success: false, message: 'Order not found' });
    }

    await order.update({
        status: 'confirmed',
        confirmedAt: new Date()
    });

    req.flash('success', 'Order confirmed');
    res.redirect(`/sales/orders/${order.id}`);
}));

// ==========================================
// QUOTATIONS
// ==========================================

/**
 * GET /sales/quotations - List quotations
 */
router.get('/quotations', isAuthenticated, asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || PAGINATION.DEFAULT_PAGE_SIZE;
    const offset = (page - 1) * limit;

    const { count, rows: quotations } = await sequelize.models.Quotation.findAndCountAll({
        include: [{ model: Customer, as: 'customer' }],
        limit,
        offset,
        order: [['createdAt', 'DESC']]
    });

    const totalPages = Math.ceil(count / limit);

    res.render('sales/quotations/list', {
        title: 'Quotations',
        quotations,
        currentPage: page,
        totalPages,
        totalCount: count,
        layout: 'layouts/main'
    });
}));

/**
 * GET /sales/quotations/new - New quotation form
 */
router.get('/quotations/new', isAuthenticated, hasPermission('sales.create'), asyncHandler(async (req, res) => {
    const customers = await Customer.findAll({ where: { isActive: true }, order: [['name', 'ASC']] });
    const products = await sequelize.models.Product.findAll({ where: { isActive: true }, order: [['name', 'ASC']] });

    res.render('sales/quotations/form', {
        title: 'New Quotation',
        quotation: null,
        customers,
        products,
        layout: 'layouts/main'
    });
}));

/**
 * POST /sales/quotations - Create quotation
 */
router.post('/quotations', isAuthenticated, hasPermission('sales.create'), asyncHandler(async (req, res) => {
    const transaction = await sequelize.transaction();

    try {
        const { customerId, validUntil, notes, terms, lineItems } = req.body;
        const items = Array.isArray(lineItems) ? lineItems : (lineItems ? [lineItems] : []);

        let subtotal = 0;
        let taxAmount = 0;

        items.forEach(item => {
            const lineTotal = parseFloat(item.quantity) * parseFloat(item.unitPrice);
            const lineTax = lineTotal * (parseFloat(item.taxRate || 18) / 100);
            subtotal += lineTotal;
            taxAmount += lineTax;
        });

        const quotation = await sequelize.models.Quotation.create({
            customerId,
            validUntil,
            notes,
            terms,
            subtotal,
            taxAmount,
            totalAmount: subtotal + taxAmount,
            createdById: req.user.id
        }, { transaction });

        // Create line items
        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            const lineTotal = parseFloat(item.quantity) * parseFloat(item.unitPrice);
            
            await sequelize.models.QuotationLine.create({
                quotationId: quotation.id,
                productId: item.productId || null,
                description: item.description,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                taxRate: item.taxRate || 18,
                lineTotal,
                sortOrder: i
            }, { transaction });
        }

        await transaction.commit();

        req.flash('success', 'Quotation created successfully');
        res.redirect(`/sales/quotations/${quotation.id}`);
    } catch (error) {
        await transaction.rollback();
        throw error;
    }
}));

/**
 * GET /sales/quotations/:id - View quotation
 */
router.get('/quotations/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const quotation = await sequelize.models.Quotation.findByPk(req.params.id, {
        include: [
            { model: Customer, as: 'customer' },
            { model: sequelize.models.QuotationLine, as: 'lines' }
        ]
    });

    if (!quotation) {
        req.flash('error', 'Quotation not found');
        return res.redirect('/sales/quotations');
    }

    res.render('sales/quotations/view', {
        title: `Quotation ${quotation.quotationNumber}`,
        quotation,
        layout: 'layouts/main'
    });
}));

/**
 * POST /sales/quotations/:id/send - Send quotation to customer
 */
router.post('/quotations/:id/send', isAuthenticated, asyncHandler(async (req, res) => {
    const quotation = await sequelize.models.Quotation.findByPk(req.params.id, {
        include: [{ model: Customer, as: 'customer' }]
    });

    if (!quotation) {
        return res.status(404).json({ success: false, message: 'Quotation not found' });
    }

    await quotation.update({ status: 'sent' });
    // TODO: Send email to customer

    req.flash('success', 'Quotation marked as sent');
    res.redirect(`/sales/quotations/${quotation.id}`);
}));

/**
 * POST /sales/quotations/:id/convert - Convert quotation to sales order
 */
router.post('/quotations/:id/convert', isAuthenticated, hasPermission('sales.create'), asyncHandler(async (req, res) => {
    const transaction = await sequelize.transaction();

    try {
        const quotation = await sequelize.models.Quotation.findByPk(req.params.id, {
            include: [{ model: sequelize.models.QuotationLine, as: 'lines' }]
        });

        if (!quotation) {
            await transaction.rollback();
            req.flash('error', 'Quotation not found');
            return res.redirect('/sales/quotations');
        }

        // Create sales order from quotation
        const salesOrder = await SalesOrder.create({
            customerId: quotation.customerId,
            subtotal: quotation.subtotal,
            taxAmount: quotation.taxAmount,
            totalAmount: quotation.totalAmount,
            notes: quotation.notes,
            status: 'pending'
        }, { transaction });

        // Create order lines from quotation lines
        for (const line of quotation.lines) {
            await SalesOrderLine.create({
                salesOrderId: salesOrder.id,
                productId: line.productId,
                description: line.description,
                quantity: line.quantity,
                unitPrice: line.unitPrice,
                discountPercent: line.discountPercent || 0,
                taxRate: line.taxRate,
                lineTotal: line.lineTotal,
                sortOrder: line.sortOrder
            }, { transaction });
        }

        // Update quotation status
        await quotation.update({
            status: 'converted',
            convertedToOrderId: salesOrder.id
        }, { transaction });

        await transaction.commit();

        req.flash('success', `Quotation converted to Order #${salesOrder.orderNumber}`);
        res.redirect(`/sales/orders/${salesOrder.id}`);
    } catch (error) {
        await transaction.rollback();
        throw error;
    }
}));

module.exports = router;

