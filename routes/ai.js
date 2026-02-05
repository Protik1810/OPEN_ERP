/**
 * AI Routes
 * Handles AI chatbot and document upload/extraction with database queries
 */

const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { Op } = require('sequelize');
const { isAuthenticated } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const geminiService = require('../services/geminiService');
const { 
    DocumentUpload, Customer, Vendor, Invoice, InvoiceLine, 
    PurchaseOrder, Product, Employee, Project, SalesOrder, LeaveRequest 
} = require('../models');

// Configure multer for document uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = path.join(__dirname, '../public/uploads/documents');
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueName = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}${path.extname(file.originalname)}`;
        cb(null, uniqueName);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf'];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type. Only images and PDFs are allowed.'));
        }
    }
});

/**
 * Helper: Search database based on query intent
 */
async function searchDatabase(query) {
    const lowerQuery = query.toLowerCase();
    const results = { type: null, data: [], links: [] };

    try {
        // Invoice search
        if (lowerQuery.includes('invoice') || lowerQuery.includes('bill')) {
            const invoices = await Invoice.findAll({
                include: [{ model: Customer, as: 'customer' }],
                order: [['createdAt', 'DESC']],
                limit: 5
            });
            if (invoices.length > 0) {
                results.type = 'invoices';
                results.data = invoices.map(inv => ({
                    id: inv.id,
                    number: inv.invoiceNumber,
                    customer: inv.customer?.name || 'N/A',
                    amount: parseFloat(inv.totalAmount || 0).toLocaleString('en-IN'),
                    status: inv.status,
                    link: `/finance/invoices/${inv.id}`
                }));
            }
        }

        // Customer search
        else if (lowerQuery.includes('customer') || lowerQuery.includes('client')) {
            const searchTerm = lowerQuery.replace(/customer|client|show|find|list|me|the|all/gi, '').trim();
            const whereClause = searchTerm ? { name: { [Op.iLike]: `%${searchTerm}%` } } : {};
            
            const customers = await Customer.findAll({
                where: whereClause,
                order: [['name', 'ASC']],
                limit: 5
            });
            if (customers.length > 0) {
                results.type = 'customers';
                results.data = customers.map(c => ({
                    id: c.id,
                    name: c.name,
                    email: c.email || 'N/A',
                    phone: c.phone || 'N/A',
                    link: `/finance/customers/${c.id}`
                }));
            }
        }

        // Product/Inventory search
        else if (lowerQuery.includes('product') || lowerQuery.includes('inventory') || lowerQuery.includes('stock')) {
            const products = await Product.findAll({
                order: [['name', 'ASC']],
                limit: 5
            });
            if (products.length > 0) {
                results.type = 'products';
                results.data = products.map(p => ({
                    id: p.id,
                    name: p.name,
                    sku: p.sku || 'N/A',
                    stock: p.stockQuantity || 0,
                    price: parseFloat(p.sellingPrice || 0).toLocaleString('en-IN'),
                    link: `/inventory/products/${p.id}`
                }));
            }
        }

        // Employee search
        else if (lowerQuery.includes('employee') || lowerQuery.includes('staff') || lowerQuery.includes('team')) {
            const employees = await Employee.findAll({
                order: [['firstName', 'ASC']],
                limit: 5
            });
            if (employees.length > 0) {
                results.type = 'employees';
                results.data = employees.map(e => ({
                    id: e.id,
                    name: `${e.firstName} ${e.lastName}`,
                    designation: e.designation || 'N/A',
                    department: e.departmentId || 'N/A',
                    link: `/hr/employees/${e.id}`
                }));
            }
        }

        // Project search
        else if (lowerQuery.includes('project') || lowerQuery.includes('task')) {
            const projects = await Project.findAll({
                order: [['createdAt', 'DESC']],
                limit: 5
            });
            if (projects.length > 0) {
                results.type = 'projects';
                results.data = projects.map(p => ({
                    id: p.id,
                    name: p.name,
                    status: p.status || 'N/A',
                    progress: `${p.progress || 0}%`,
                    link: `/projects/${p.id}`
                }));
            }
        }

        // Sales Order search
        else if (lowerQuery.includes('sales') || lowerQuery.includes('order')) {
            const orders = await SalesOrder.findAll({
                include: [{ model: Customer, as: 'customer' }],
                order: [['createdAt', 'DESC']],
                limit: 5
            });
            if (orders.length > 0) {
                results.type = 'sales_orders';
                results.data = orders.map(o => ({
                    id: o.id,
                    number: o.orderNumber,
                    customer: o.customer?.name || 'N/A',
                    amount: parseFloat(o.totalAmount || 0).toLocaleString('en-IN'),
                    status: o.status,
                    link: `/sales/orders/${o.id}`
                }));
            }
        }

        // Leave request search
        else if (lowerQuery.includes('leave') || lowerQuery.includes('vacation') || lowerQuery.includes('absence')) {
            const leaves = await LeaveRequest.findAll({
                include: [{ model: Employee, as: 'employee' }],
                order: [['createdAt', 'DESC']],
                limit: 5
            });
            if (leaves.length > 0) {
                results.type = 'leave_requests';
                results.data = leaves.map(l => ({
                    id: l.id,
                    employee: l.employee ? `${l.employee.firstName} ${l.employee.lastName}` : 'N/A',
                    type: l.leaveType,
                    dates: `${new Date(l.startDate).toLocaleDateString()} - ${new Date(l.endDate).toLocaleDateString()}`,
                    status: l.status,
                    link: `/hr/leaves/${l.id}`
                }));
            }
        }

        // Purchase Order search
        else if (lowerQuery.includes('purchase') || lowerQuery.includes('po') || lowerQuery.includes('vendor')) {
            const pos = await PurchaseOrder.findAll({
                order: [['createdAt', 'DESC']],
                limit: 5
            });
            if (pos.length > 0) {
                results.type = 'purchase_orders';
                results.data = pos.map(p => ({
                    id: p.id,
                    number: p.poNumber,
                    vendor: p.vendorName || 'N/A',
                    amount: parseFloat(p.totalAmount || 0).toLocaleString('en-IN'),
                    status: p.status,
                    link: `/inventory/purchase-orders/${p.id}`
                }));
            }
        }

    } catch (error) {
        console.error('Database search error:', error);
    }

    return results;
}

/**
 * Format search results as HTML with hyperlinks
 */
function formatResultsAsHtml(results) {
    if (!results.data || results.data.length === 0) {
        return null;
    }

    let html = '';
    
    switch (results.type) {
        case 'invoices':
            html = `<strong>📄 Found ${results.data.length} invoice(s):</strong><ul>`;
            results.data.forEach(inv => {
                html += `<li><a href="${inv.link}" target="_blank">${inv.number}</a> - ${inv.customer} - ₹${inv.amount} (${inv.status})</li>`;
            });
            html += '</ul>';
            break;

        case 'customers':
            html = `<strong>👥 Found ${results.data.length} customer(s):</strong><ul>`;
            results.data.forEach(c => {
                html += `<li><a href="${c.link}" target="_blank">${c.name}</a> - ${c.email}</li>`;
            });
            html += '</ul>';
            break;

        case 'products':
            html = `<strong>📦 Found ${results.data.length} product(s):</strong><ul>`;
            results.data.forEach(p => {
                html += `<li><a href="${p.link}" target="_blank">${p.name}</a> - SKU: ${p.sku} - Stock: ${p.stock} - ₹${p.price}</li>`;
            });
            html += '</ul>';
            break;

        case 'employees':
            html = `<strong>👨‍💼 Found ${results.data.length} employee(s):</strong><ul>`;
            results.data.forEach(e => {
                html += `<li><a href="${e.link}" target="_blank">${e.name}</a> - ${e.designation}</li>`;
            });
            html += '</ul>';
            break;

        case 'projects':
            html = `<strong>📋 Found ${results.data.length} project(s):</strong><ul>`;
            results.data.forEach(p => {
                html += `<li><a href="${p.link}" target="_blank">${p.name}</a> - ${p.status} - ${p.progress}</li>`;
            });
            html += '</ul>';
            break;

        case 'sales_orders':
            html = `<strong>🛒 Found ${results.data.length} sales order(s):</strong><ul>`;
            results.data.forEach(o => {
                html += `<li><a href="${o.link}" target="_blank">${o.number}</a> - ${o.customer} - ₹${o.amount} (${o.status})</li>`;
            });
            html += '</ul>';
            break;

        case 'leave_requests':
            html = `<strong>🏖️ Found ${results.data.length} leave request(s):</strong><ul>`;
            results.data.forEach(l => {
                html += `<li><a href="${l.link}" target="_blank">${l.employee}</a> - ${l.type} - ${l.dates} (${l.status})</li>`;
            });
            html += '</ul>';
            break;

        case 'purchase_orders':
            html = `<strong>🛍️ Found ${results.data.length} purchase order(s):</strong><ul>`;
            results.data.forEach(p => {
                html += `<li><a href="${p.link}" target="_blank">${p.number}</a> - ${p.vendor} - ₹${p.amount} (${p.status})</li>`;
            });
            html += '</ul>';
            break;
    }

    return html;
}

/**
 * Rule-based response generator (fallback when Gemini API fails)
 */
function generateSmartResponse(message) {
    const lowerMsg = message.toLowerCase().trim();
    
    // Greetings
    if (/^(hi|hello|hey|hola|greetings|good\s*(morning|afternoon|evening))/.test(lowerMsg)) {
        const greetings = [
            "Hello! 👋 I'm your OPEN ERP assistant. How can I help you today?",
            "Hi there! 😊 Welcome to OPEN ERP. What would you like to do?",
            "Hey! 👋 Ready to help you with invoices, customers, products, and more!"
        ];
        return { response: greetings[Math.floor(Math.random() * greetings.length)], fetchData: null };
    }
    
    // How are you / status
    if (/how\s*(are\s*you|r\s*u|is\s*it\s*going)|what's\s*up|wassup/.test(lowerMsg)) {
        return { response: "I'm doing great, thanks for asking! 😊 Ready to help you with your ERP tasks. What do you need?", fetchData: null };
    }
    
    // What can you do / help
    if (/what\s*(can\s*you\s*do|are\s*your\s*capabilities)|help|features|abilities/.test(lowerMsg)) {
        return { 
            response: `I'm your OPEN ERP assistant! Here's what I can help with:<br><br>
📄 <strong>Invoices</strong> - "show invoices"<br>
👥 <strong>Customers</strong> - "list customers"<br>
📦 <strong>Products</strong> - "show products"<br>
👨‍💼 <strong>Employees</strong> - "list employees"<br>
📋 <strong>Projects</strong> - "show projects"<br>
🛒 <strong>Orders</strong> - "show orders"<br>
📎 <strong>Upload</strong> - Click the paperclip to auto-extract document data<br><br>
Just ask naturally!`, 
            fetchData: null 
        };
    }
    
    // Who are you
    if (/who\s*(are\s*you|r\s*u)|what\s*are\s*you|your\s*name/.test(lowerMsg)) {
        return { response: "I'm your OPEN ERP AI assistant! 🤖 I help you manage invoices, customers, products, employees, and more. How can I assist you today?", fetchData: null };
    }
    
    // Thanks
    if (/thank|thanks|thx|ty/.test(lowerMsg)) {
        return { response: "You're welcome! 😊 Let me know if you need anything else.", fetchData: null };
    }
    
    // Bye
    if (/bye|goodbye|see\s*you|later|exit|quit/.test(lowerMsg)) {
        return { response: "Goodbye! 👋 Have a great day! Come back anytime you need help.", fetchData: null };
    }
    
    // Invoice queries
    if (/invoice|bill|billing/.test(lowerMsg)) {
        return { response: "Here are your recent invoices:", fetchData: 'invoice' };
    }
    
    // Customer queries
    if (/customer|client/.test(lowerMsg)) {
        return { response: "Here are your customers:", fetchData: 'customer' };
    }
    
    // Product queries
    if (/product|inventory|stock|item/.test(lowerMsg)) {
        return { response: "Here are your products:", fetchData: 'product' };
    }
    
    // Employee queries
    if (/employee|staff|team|worker|hr/.test(lowerMsg)) {
        return { response: "Here are your employees:", fetchData: 'employee' };
    }
    
    // Project queries
    if (/project|task/.test(lowerMsg)) {
        return { response: "Here are your projects:", fetchData: 'project' };
    }
    
    // Order queries
    if (/order|sale/.test(lowerMsg)) {
        return { response: "Here are your recent orders:", fetchData: 'sales order' };
    }
    
    // Purchase order queries
    if (/purchase|po\b|vendor/.test(lowerMsg)) {
        return { response: "Here are your purchase orders:", fetchData: 'purchase order' };
    }
    
    // Leave queries
    if (/leave|vacation|holiday|absence/.test(lowerMsg)) {
        return { response: "Here are the leave requests:", fetchData: 'leave' };
    }
    
    // Create/add queries
    if (/create|add|new|make/.test(lowerMsg)) {
        let target = 'record';
        if (/invoice/.test(lowerMsg)) target = 'invoice';
        else if (/customer|client/.test(lowerMsg)) target = 'customer';
        else if (/product/.test(lowerMsg)) target = 'product';
        
        return { 
            response: `To create a new ${target}, you can:<br><br>
• <a href="/finance/invoices/new">Create Invoice</a><br>
• <a href="/finance/customers/new">Add Customer</a><br>
• <a href="/inventory/products/new">Add Product</a><br>
• Or upload a document with 📎 for auto-fill!`,
            fetchData: null 
        };
    }
    
    // Default response
    return { 
        response: `I understand you're asking about "${message}". 🤔<br><br>
I can help you with:<br>
• "show invoices" - View your invoices<br>
• "list customers" - See all customers<br>
• "show products" - Check inventory<br>
• "list employees" - View staff<br><br>
What would you like to do?`,
        fetchData: null 
    };
}

/**
 * POST /api/ai/chat - Handle chatbot messages with natural language understanding
 */
router.post('/chat', isAuthenticated, asyncHandler(async (req, res) => {
    const { message } = req.body;

    if (!message || message.trim() === '') {
        return res.status(400).json({ error: 'Message is required' });
    }

    console.log('[AI Chat] Received message:', message);

    // First, try rule-based response (always works)
    const smartResponse = generateSmartResponse(message);
    let reply = smartResponse.response;
    let dbHtml = null;

    // Fetch data if needed
    if (smartResponse.fetchData) {
        try {
            const dbResults = await searchDatabase(smartResponse.fetchData);
            dbHtml = formatResultsAsHtml(dbResults);
        } catch (e) {
            console.error('[AI Chat] Database search error:', e.message);
        }
    }

    // Try Gemini for more natural responses (if available)
    if (process.env.GEMINI_API_KEY && !smartResponse.fetchData) {
        try {
            const { GoogleGenerativeAI } = require('@google/generative-ai');
            const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
            const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

            const prompt = `You are a friendly AI assistant for OPEN ERP. User says: "${message}"
            
Respond naturally in 1-2 sentences. Be helpful and friendly. Use an emoji occasionally.
Do NOT mention being an AI or having limitations. Just respond helpfully.`;

            const result = await model.generateContent(prompt);
            const geminiReply = result.response.text();
            
            if (geminiReply && geminiReply.length > 5) {
                reply = geminiReply;
                console.log('[AI Chat] Used Gemini response');
            }
        } catch (error) {
            console.log('[AI Chat] Gemini failed, using rule-based response:', error.message);
            // Keep using the rule-based response
        }
    }

    // Combine reply with database results
    if (dbHtml) {
        reply = reply + '<br><br>' + dbHtml;
    }

    // Clean up markdown to HTML
    reply = reply.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    reply = reply.replace(/\n/g, '<br>');
    reply = reply.replace(/<br><br><br>/g, '<br><br>');

    console.log('[AI Chat] Sending reply');
    res.json({ reply });
}));

/**
 * POST /api/ai/upload-document - Upload and extract document data
 */
router.post('/upload-document', isAuthenticated, upload.single('document'), asyncHandler(async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }

    const documentType = req.body.documentType || 'invoice';
    const startTime = Date.now();

    // Create upload record
    const docUpload = await DocumentUpload.create({
        userId: req.user.id,
        documentType,
        originalFilename: req.file.originalname,
        filePath: `/uploads/documents/${req.file.filename}`,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
        status: 'processing'
    });

    try {
        // Extract data using Gemini
        const extractedData = await geminiService.extractDocumentData(req.file.path, documentType);

        const processingTime = Date.now() - startTime;

        // Update record with extracted data
        await docUpload.update({
            extractedData,
            status: 'pending_review',
            processingTime
        });

        // Generate review URL based on document type
        let reviewUrl = `/api/ai/review/${docUpload.id}`;
        if (documentType === 'invoice') {
            reviewUrl = `/finance/invoices/review/${docUpload.id}`;
        } else if (documentType === 'purchase_order') {
            reviewUrl = `/inventory/purchase-orders/review/${docUpload.id}`;
        }

        res.json({
            success: true,
            uploadId: docUpload.id,
            extractedData,
            reviewUrl,
            processingTime
        });

    } catch (error) {
        console.error('Document extraction error:', error);
        
        await docUpload.update({
            status: 'error',
            errorMessage: error.message
        });

        res.status(500).json({ 
            error: 'Failed to extract document data', 
            message: error.message 
        });
    }
}));

/**
 * GET /api/ai/review/:id - Get extracted data for review
 */
router.get('/review/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const docUpload = await DocumentUpload.findByPk(req.params.id);

    if (!docUpload) {
        return res.status(404).json({ error: 'Document not found' });
    }

    if (docUpload.userId !== req.user.id) {
        return res.status(403).json({ error: 'Access denied' });
    }

    res.json({
        id: docUpload.id,
        documentType: docUpload.documentType,
        originalFilename: docUpload.originalFilename,
        filePath: docUpload.filePath,
        extractedData: docUpload.extractedData,
        correctedData: docUpload.correctedData,
        status: docUpload.status,
        createdAt: docUpload.createdAt
    });
}));

/**
 * POST /api/ai/confirm/:id - Confirm extracted data and create record
 */
router.post('/confirm/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const docUpload = await DocumentUpload.findByPk(req.params.id);

    if (!docUpload) {
        return res.status(404).json({ error: 'Document not found' });
    }

    if (docUpload.userId !== req.user.id) {
        return res.status(403).json({ error: 'Access denied' });
    }

    const { correctedData } = req.body;
    const finalData = correctedData || docUpload.extractedData;

    try {
        let createdRecord = null;
        let createdRecordType = null;

        if (docUpload.documentType === 'invoice') {
            // Create invoice from extracted data
            let customer = await Customer.findOne({ 
                where: { name: finalData.vendorName || finalData.customerName }
            });
            
            if (!customer) {
                customer = await Customer.create({
                    name: finalData.vendorName || finalData.customerName || 'Unknown Customer',
                    address: finalData.vendorAddress || finalData.customerAddress,
                    gstin: finalData.vendorGstin || finalData.customerGstin,
                    isActive: true
                });
            }

            const invoice = await Invoice.create({
                customer_id: customer.id,
                invoiceNumber: finalData.invoiceNumber || `INV-${Date.now()}`,
                invoiceDate: finalData.invoiceDate || new Date(),
                dueDate: finalData.dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
                subtotalAmount: parseFloat(finalData.subtotal) || 0,
                taxAmount: (parseFloat(finalData.cgst) || 0) + (parseFloat(finalData.sgst) || 0) + (parseFloat(finalData.igst) || 0),
                totalAmount: parseFloat(finalData.totalAmount) || 0,
                status: 'draft',
                notes: finalData.notes,
                createdById: req.user.id
            });

            if (finalData.items && Array.isArray(finalData.items)) {
                for (let i = 0; i < finalData.items.length; i++) {
                    const item = finalData.items[i];
                    await InvoiceLine.create({
                        invoice_id: invoice.id,
                        description: item.description || 'Item',
                        hsnCode: item.hsn,
                        quantity: parseFloat(item.quantity) || 1,
                        unitPrice: parseFloat(item.unitPrice) || parseFloat(item.amount) || 0,
                        amount: parseFloat(item.amount) || 0,
                        sortOrder: i
                    });
                }
            }

            createdRecord = invoice;
            createdRecordType = 'Invoice';
        }

        await docUpload.update({
            correctedData: correctedData || null,
            status: 'approved',
            createdRecordId: createdRecord?.id,
            createdRecordType
        });

        res.json({
            success: true,
            message: `${createdRecordType} created successfully`,
            recordId: createdRecord?.id,
            recordType: createdRecordType,
            redirectUrl: createdRecordType === 'Invoice' ? `/finance/invoices/${createdRecord.id}` : '/dashboard'
        });

    } catch (error) {
        console.error('Record creation error:', error);
        res.status(500).json({ 
            error: 'Failed to create record', 
            message: error.message 
        });
    }
}));

/**
 * GET /api/ai/uploads - List user's document uploads
 */
router.get('/uploads', isAuthenticated, asyncHandler(async (req, res) => {
    const uploads = await DocumentUpload.findAll({
        where: { userId: req.user.id },
        order: [['createdAt', 'DESC']],
        limit: 20
    });

    res.json(uploads);
}));

module.exports = router;
