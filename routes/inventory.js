/**
 * Inventory Routes
 */

const express = require('express');
const router = express.Router();
const { isAuthenticated, hasPermission, hasModuleAccess } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { validateProduct } = require('../middleware/validation');
const { 
    Product, ProductCategory, Warehouse, InventoryItem,
    PurchaseOrder, PurchaseOrderLine, Vendor
} = require('../models');
const { Op } = require('sequelize');
const { sequelize } = require('../config/database');
const { PO_STATUS, PAGINATION } = require('../config/constants');

// Apply module access check
router.use(hasModuleAccess('inventory'));

/**
 * GET /inventory - Inventory dashboard
 */
router.get('/', isAuthenticated, asyncHandler(async (req, res) => {
    const [
        totalProducts,
        totalCategories,
        totalWarehouses,
        lowStockCount,
        pendingPOs
    ] = await Promise.all([
        Product.count({ where: { isActive: true } }),
        ProductCategory.count({ where: { isActive: true } }),
        Warehouse.count({ where: { isActive: true } }),
        // Low Stock Calculation: Products where total quantity <= reorder level
        sequelize.query(`
            SELECT COUNT(*) as "count"
            FROM (
                SELECT p.id 
                FROM "products" p
                LEFT JOIN "inventory_items" i ON p.id = i."product_id"
                WHERE p."is_active" = true
                GROUP BY p.id, p."reorder_level"
                HAVING COALESCE(SUM(i.quantity), 0) <= p."reorder_level"
            ) as low_stock
        `, { type: sequelize.QueryTypes.SELECT }).then(result => parseInt(result[0].count)),
        PurchaseOrder.count({ where: { status: 'pending_approval' } })
    ]);

    res.render('inventory/index', {
        title: 'Inventory',
        stats: {
            totalProducts,
            totalCategories,
            totalWarehouses,
            lowStockCount,
            pendingPOs
        },
        layout: 'layouts/main'
    });
}));

// ==========================================
// PRODUCTS
// ==========================================

/**
 * GET /inventory/products - List products
 */
router.get('/products', isAuthenticated, asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || PAGINATION.DEFAULT_PAGE_SIZE;
    const offset = (page - 1) * limit;
    const search = req.query.search || '';
    const category = req.query.category || '';

    const where = { isActive: true };
    
    if (search) {
        where[Op.or] = [
            { name: { [Op.iLike]: `%${search}%` } },
            { sku: { [Op.iLike]: `%${search}%` } }
        ];
    }

    if (category) {
        where.categoryId = category;
    }

    const { count, rows: products } = await Product.findAndCountAll({
        where,
        include: [{ model: ProductCategory, as: 'category' }],
        limit,
        offset,
        order: [['name', 'ASC']]
    });

    const categories = await ProductCategory.findAll({
        where: { isActive: true },
        order: [['name', 'ASC']]
    });

    const totalPages = Math.ceil(count / limit);

    res.render('inventory/products/list', {
        title: 'Products',
        products,
        categories,
        currentPage: page,
        totalPages,
        totalCount: count,
        search,
        selectedCategory: category,
        layout: 'layouts/main'
    });
}));

/**
 * GET /inventory/products/new - New product form
 */
router.get('/products/new', isAuthenticated, hasPermission('inventory.create'), asyncHandler(async (req, res) => {
    const categories = await ProductCategory.findAll({
        where: { isActive: true },
        order: [['name', 'ASC']]
    });

    res.render('inventory/products/form', {
        title: 'Add Product',
        product: null,
        categories,
        layout: 'layouts/main'
    });
}));

/**
 * POST /inventory/products - Create product
 */
router.post('/products', isAuthenticated, hasPermission('inventory.create'), validateProduct, asyncHandler(async (req, res) => {
    const product = await Product.create(req.body);
    
    req.flash('success', 'Product created successfully');
    res.redirect(`/inventory/products/${product.id}`);
}));

/**
 * GET /inventory/products/:id - View product
 */
router.get('/products/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const product = await Product.findByPk(req.params.id, {
        include: [
            { model: ProductCategory, as: 'category' },
            { 
                model: InventoryItem, 
                as: 'inventoryItems',
                include: [{ model: Warehouse, as: 'warehouse' }]
            }
        ]
    });

    if (!product) {
        req.flash('error', 'Product not found');
        return res.redirect('/inventory/products');
    }

    // Calculate total stock
    const totalStock = product.inventoryItems.reduce((sum, item) => 
        sum + parseFloat(item.quantity), 0
    );

    res.render('inventory/products/view', {
        title: product.name,
        product,
        totalStock,
        layout: 'layouts/main'
    });
}));

/**
 * GET /inventory/products/:id/edit - Edit product form
 */
router.get('/products/:id/edit', isAuthenticated, hasPermission('inventory.edit'), asyncHandler(async (req, res) => {
    const product = await Product.findByPk(req.params.id);

    if (!product) {
        req.flash('error', 'Product not found');
        return res.redirect('/inventory/products');
    }

    const categories = await ProductCategory.findAll({
        where: { isActive: true },
        order: [['name', 'ASC']]
    });

    res.render('inventory/products/form', {
        title: `Edit ${product.name}`,
        product,
        categories,
        layout: 'layouts/main'
    });
}));

/**
 * PUT /inventory/products/:id - Update product
 */
router.put('/products/:id', isAuthenticated, hasPermission('inventory.edit'), validateProduct, asyncHandler(async (req, res) => {
    const product = await Product.findByPk(req.params.id);

    if (!product) {
        req.flash('error', 'Product not found');
        return res.redirect('/inventory/products');
    }

    await product.update(req.body);
    
    req.flash('success', 'Product updated successfully');
    res.redirect(`/inventory/products/${product.id}`);
}));

/**
 * DELETE /inventory/products/:id - Delete product
 */
router.delete('/products/:id', isAuthenticated, hasPermission('inventory.delete'), asyncHandler(async (req, res) => {
    const product = await Product.findByPk(req.params.id);

    if (!product) {
        return res.status(404).json({ success: false, message: 'Product not found' });
    }

    await product.update({ isActive: false });

    if (req.xhr) {
        return res.json({ success: true, message: 'Product deleted successfully' });
    }

    req.flash('success', 'Product deleted successfully');
    res.redirect('/inventory/products');
}));

// ==========================================
// CATEGORIES
// ==========================================

/**
 * GET /inventory/categories - List categories
 */
router.get('/categories', isAuthenticated, asyncHandler(async (req, res) => {
    const categories = await ProductCategory.findAll({
        where: { isActive: true },
        include: [
            { model: ProductCategory, as: 'parent' },
            { model: ProductCategory, as: 'children' }
        ],
        order: [['sortOrder', 'ASC'], ['name', 'ASC']]
    });

    res.render('inventory/categories/list', {
        title: 'Product Categories',
        categories,
        layout: 'layouts/main'
    });
}));

/**
 * POST /inventory/categories - Create category
 */
router.post('/categories', isAuthenticated, hasPermission('inventory.create'), asyncHandler(async (req, res) => {
    const { name, parentId, description } = req.body;
    
    // Generate slug
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

    const category = await ProductCategory.create({
        name,
        slug,
        parentId: parentId || null,
        description
    });

    if (req.xhr) {
        return res.json({ success: true, category });
    }

    req.flash('success', 'Category created successfully');
    res.redirect('/inventory/categories');
}));

// ==========================================
// WAREHOUSES
// ==========================================

/**
 * GET /inventory/warehouses - List warehouses
 */
router.get('/warehouses', isAuthenticated, asyncHandler(async (req, res) => {
    const warehouses = await Warehouse.findAll({
        where: { isActive: true },
        order: [['name', 'ASC']]
    });

    res.render('inventory/warehouses/list', {
        title: 'Warehouses',
        warehouses,
        layout: 'layouts/main'
    });
}));

/**
 * GET /inventory/warehouses/new - New warehouse form
 */
router.get('/warehouses/new', isAuthenticated, hasPermission('inventory.create'), (req, res) => {
    res.render('inventory/warehouses/form', {
        title: 'Add Warehouse',
        warehouse: null,
        layout: 'layouts/main'
    });
});

/**
 * POST /inventory/warehouses - Create warehouse
 */
router.post('/warehouses', isAuthenticated, hasPermission('inventory.create'), asyncHandler(async (req, res) => {
    const warehouse = await Warehouse.create(req.body);
    
    req.flash('success', 'Warehouse created successfully');
    res.redirect(`/inventory/warehouses/${warehouse.id}`);
}));

/**
 * GET /inventory/warehouses/:id - View warehouse
 */
router.get('/warehouses/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const warehouse = await Warehouse.findByPk(req.params.id, {
        include: [
            { 
                model: InventoryItem, 
                as: 'inventoryItems',
                include: [{ model: Product, as: 'product' }]
            }
        ]
    });

    if (!warehouse) {
        req.flash('error', 'Warehouse not found');
        return res.redirect('/inventory/warehouses');
    }

    res.render('inventory/warehouses/view', {
        title: warehouse.name,
        warehouse,
        layout: 'layouts/main'
    });
}));

// ==========================================
// STOCK MOVEMENTS
// ==========================================

/**
 * GET /inventory/stock - Stock levels
 */
router.get('/stock', isAuthenticated, asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || PAGINATION.DEFAULT_PAGE_SIZE;
    const offset = (page - 1) * limit;
    const warehouseId = req.query.warehouse || '';

    const where = {};
    if (warehouseId) {
        where.warehouseId = warehouseId;
    }

    const { count, rows: inventoryItems } = await InventoryItem.findAndCountAll({
        where,
        include: [
            { model: Product, as: 'product' },
            { model: Warehouse, as: 'warehouse' }
        ],
        limit,
        offset,
        order: [[{ model: Product, as: 'product' }, 'name', 'ASC']]
    });

    const warehouses = await Warehouse.findAll({
        where: { isActive: true },
        order: [['name', 'ASC']]
    });

    const totalPages = Math.ceil(count / limit);

    res.render('inventory/stock/list', {
        title: 'Stock Levels',
        inventoryItems,
        warehouses,
        currentPage: page,
        totalPages,
        totalCount: count,
        selectedWarehouse: warehouseId,
        layout: 'layouts/main'
    });
}));

/**
 * POST /inventory/stock/adjust - Adjust stock
 */
router.post('/stock/adjust', isAuthenticated, hasPermission('inventory.edit'), asyncHandler(async (req, res) => {
    const { productId, warehouseId, quantity, reason } = req.body;

    let inventoryItem = await InventoryItem.findOne({
        where: { productId, warehouseId }
    });

    const transaction = await sequelize.transaction();

    try {
        if (!inventoryItem) {
            inventoryItem = await InventoryItem.create({
                productId,
                warehouseId,
                quantity: parseFloat(quantity)
            }, { transaction });
        } else {
            const newQuantity = parseFloat(inventoryItem.quantity) + parseFloat(quantity);
            await inventoryItem.update({ quantity: newQuantity }, { transaction });
        }

        // TODO: Create stock movement record

        await transaction.commit();

        req.flash('success', 'Stock adjusted successfully');
        res.redirect('/inventory/stock');
    } catch (error) {
        await transaction.rollback();
        throw error;
    }
}));

// ==========================================
// PURCHASE ORDERS
// ==========================================

/**
 * GET /inventory/purchase-orders - List POs
 */
router.get('/purchase-orders', isAuthenticated, asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || PAGINATION.DEFAULT_PAGE_SIZE;
    const offset = (page - 1) * limit;
    const status = req.query.status || '';

    const where = {};
    if (status) {
        where.status = status;
    }

    const { count, rows: purchaseOrders } = await PurchaseOrder.findAndCountAll({
        where,
        include: [{ model: Vendor, as: 'vendor' }],
        limit,
        offset,
        order: [['createdAt', 'DESC']]
    });

    const totalPages = Math.ceil(count / limit);

    res.render('inventory/purchase-orders/list', {
        title: 'Purchase Orders',
        purchaseOrders,
        currentPage: page,
        totalPages,
        totalCount: count,
        status,
        statuses: Object.values(PO_STATUS),
        layout: 'layouts/main'
    });
}));

/**
 * GET /inventory/purchase-orders/new - New PO form
 */
router.get('/purchase-orders/new', isAuthenticated, hasPermission('inventory.create'), asyncHandler(async (req, res) => {
    const vendors = await Vendor.findAll({
        where: { isActive: true },
        order: [['name', 'ASC']]
    });

    const products = await Product.findAll({
        where: { isActive: true },
        order: [['name', 'ASC']]
    });

    const warehouses = await Warehouse.findAll({
        where: { isActive: true },
        order: [['name', 'ASC']]
    });

    res.render('inventory/purchase-orders/form', {
        title: 'Create Purchase Order',
        purchaseOrder: null,
        vendors,
        products,
        warehouses,
        layout: 'layouts/main'
    });
}));

/**
 * POST /inventory/purchase-orders - Create PO
 */
router.post('/purchase-orders', isAuthenticated, hasPermission('inventory.create'), asyncHandler(async (req, res) => {
    const { vendorId, orderDate, expectedDate, warehouseId, notes, items } = req.body;

    const transaction = await sequelize.transaction();

    try {
        const lineItems = JSON.parse(items);

        let subtotal = 0;
        let totalTax = 0;

        lineItems.forEach(item => {
            const amount = parseFloat(item.quantity) * parseFloat(item.unitPrice);
            const tax = amount * (parseFloat(item.taxRate || 18) / 100);
            subtotal += amount;
            totalTax += tax;
        });

        const purchaseOrder = await PurchaseOrder.create({
            vendorId,
            orderDate,
            expectedDate,
            warehouseId,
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
            const taxAmount = amount * (parseFloat(item.taxRate || 18) / 100);

            await PurchaseOrderLine.create({
                purchaseOrderId: purchaseOrder.id,
                productId: item.productId,
                description: item.description || '',
                quantity: item.quantity,
                unit: item.unit || 'PCS',
                unitPrice: item.unitPrice,
                taxRate: item.taxRate || 18,
                taxAmount,
                totalAmount: amount + taxAmount,
                sortOrder: i
            }, { transaction });
        }

        await transaction.commit();

        req.flash('success', 'Purchase order created successfully');
        res.redirect(`/inventory/purchase-orders/${purchaseOrder.id}`);
    } catch (error) {
        await transaction.rollback();
        throw error;
    }
}));

/**
 * GET /inventory/purchase-orders/:id - View PO
 */
router.get('/purchase-orders/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const purchaseOrder = await PurchaseOrder.findByPk(req.params.id, {
        include: [
            { model: Vendor, as: 'vendor' },
            { 
                model: PurchaseOrderLine, 
                as: 'lines',
                include: [{ model: Product, as: 'product' }]
            }
        ]
    });

    if (!purchaseOrder) {
        req.flash('error', 'Purchase order not found');
        return res.redirect('/inventory/purchase-orders');
    }

    res.render('inventory/purchase-orders/view', {
        title: `PO ${purchaseOrder.poNumber}`,
        purchaseOrder,
        layout: 'layouts/main'
    });
}));

/**
 * POST /inventory/purchase-orders/:id/approve - Approve PO
 */
router.post('/purchase-orders/:id/approve', isAuthenticated, hasPermission('inventory.edit'), asyncHandler(async (req, res) => {
    const purchaseOrder = await PurchaseOrder.findByPk(req.params.id);

    if (!purchaseOrder) {
        return res.status(404).json({ success: false, message: 'PO not found' });
    }

    await purchaseOrder.update({
        status: 'approved',
        approvedAt: new Date(),
        approvedById: req.user.id
    });

    req.flash('success', 'Purchase order approved');
    res.redirect(`/inventory/purchase-orders/${purchaseOrder.id}`);
}));

/**
 * POST /inventory/purchase-orders/:id/receive - Receive goods
 */
router.post('/purchase-orders/:id/receive', isAuthenticated, hasPermission('inventory.edit'), asyncHandler(async (req, res) => {
    const { receivedItems } = req.body;
    const purchaseOrder = await PurchaseOrder.findByPk(req.params.id, {
        include: [{ model: PurchaseOrderLine, as: 'lines' }]
    });

    if (!purchaseOrder) {
        return res.status(404).json({ success: false, message: 'PO not found' });
    }

    const transaction = await sequelize.transaction();

    try {
        const items = JSON.parse(receivedItems);
        let allReceived = true;

        for (const item of items) {
            const line = purchaseOrder.lines.find(l => l.id === item.lineId);
            if (line) {
                const newReceivedQty = parseFloat(line.receivedQuantity) + parseFloat(item.quantity);
                await line.update({ receivedQuantity: newReceivedQty }, { transaction });

                if (newReceivedQty < parseFloat(line.quantity)) {
                    allReceived = false;
                }

                // Update inventory
                let inventoryItem = await InventoryItem.findOne({
                    where: { 
                        productId: line.productId, 
                        warehouseId: purchaseOrder.warehouseId 
                    }
                });

                if (!inventoryItem) {
                    inventoryItem = await InventoryItem.create({
                        productId: line.productId,
                        warehouseId: purchaseOrder.warehouseId,
                        quantity: parseFloat(item.quantity)
                    }, { transaction });
                } else {
                    await inventoryItem.update({
                        quantity: parseFloat(inventoryItem.quantity) + parseFloat(item.quantity)
                    }, { transaction });
                }
            }
        }

        await purchaseOrder.update({
            status: allReceived ? 'received' : 'partially_received'
        }, { transaction });

        await transaction.commit();

        req.flash('success', 'Goods received successfully');
        res.redirect(`/inventory/purchase-orders/${purchaseOrder.id}`);
    } catch (error) {
        await transaction.rollback();
        throw error;
    }
}));

// ==========================================
// STOCK ADJUSTMENTS & TRANSFERS
// ==========================================

/**
 * GET /inventory/adjustments - Stock adjustments page
 */
router.get('/adjustments', isAuthenticated, asyncHandler(async (req, res) => {
    const products = await Product.findAll({
        where: { isActive: true },
        include: [{ model: ProductCategory, as: 'category' }],
        order: [['name', 'ASC']]
    });

    const warehouses = await Warehouse.findAll({
        where: { isActive: true },
        order: [['name', 'ASC']]
    });

    res.render('inventory/adjustments/index', {
        title: 'Stock Adjustments',
        products,
        warehouses,
        layout: 'layouts/main'
    });
}));

/**
 * POST /inventory/adjustments - Create stock adjustment
 */
router.post('/adjustments', isAuthenticated, hasPermission('inventory.edit'), asyncHandler(async (req, res) => {
    const { productId, warehouseId, adjustmentType, quantity, reason } = req.body;
    const transaction = await sequelize.transaction();

    try {
        let inventoryItem = await InventoryItem.findOne({
            where: { productId, warehouseId }
        });

        if (!inventoryItem) {
            inventoryItem = await InventoryItem.create({
                productId, warehouseId, quantity: 0
            }, { transaction });
        }

        const adjustQty = parseFloat(quantity);
        const newQty = adjustmentType === 'add' 
            ? inventoryItem.quantity + adjustQty 
            : Math.max(0, inventoryItem.quantity - adjustQty);

        await inventoryItem.update({ quantity: newQty }, { transaction });

        // Log the adjustment
        await sequelize.models.AuditLog.create({
            userId: req.user.id,
            action: 'update',
            entityType: 'InventoryItem',
            entityId: inventoryItem.id,
            details: `Stock ${adjustmentType}: ${adjustQty} units. Reason: ${reason || 'N/A'}`,
            ipAddress: req.ip
        }, { transaction });

        await transaction.commit();

        req.flash('success', `Stock ${adjustmentType === 'add' ? 'added' : 'removed'} successfully`);
        res.redirect('/inventory/stock');
    } catch (error) {
        await transaction.rollback();
        throw error;
    }
}));

/**
 * GET /inventory/transfers - Stock transfers page
 */
router.get('/transfers', isAuthenticated, asyncHandler(async (req, res) => {
    const products = await Product.findAll({
        where: { isActive: true },
        order: [['name', 'ASC']]
    });

    const warehouses = await Warehouse.findAll({
        where: { isActive: true },
        order: [['name', 'ASC']]
    });

    res.render('inventory/transfers/index', {
        title: 'Stock Transfers',
        products,
        warehouses,
        layout: 'layouts/main'
    });
}));

/**
 * POST /inventory/transfers - Execute stock transfer
 */
router.post('/transfers', isAuthenticated, hasPermission('inventory.edit'), asyncHandler(async (req, res) => {
    const { productId, fromWarehouseId, toWarehouseId, quantity } = req.body;
    const transaction = await sequelize.transaction();

    try {
        const transferQty = parseFloat(quantity);

        // Deduct from source warehouse
        const sourceItem = await InventoryItem.findOne({
            where: { productId, warehouseId: fromWarehouseId }
        });

        if (!sourceItem || sourceItem.quantity < transferQty) {
            await transaction.rollback();
            req.flash('error', 'Insufficient stock in source warehouse');
            return res.redirect('/inventory/transfers');
        }

        await sourceItem.update({
            quantity: sourceItem.quantity - transferQty
        }, { transaction });

        // Add to destination warehouse
        let destItem = await InventoryItem.findOne({
            where: { productId, warehouseId: toWarehouseId }
        });

        if (!destItem) {
            destItem = await InventoryItem.create({
                productId, warehouseId: toWarehouseId, quantity: transferQty
            }, { transaction });
        } else {
            await destItem.update({
                quantity: destItem.quantity + transferQty
            }, { transaction });
        }

        // Log transfer
        await sequelize.models.AuditLog.create({
            userId: req.user.id,
            action: 'update',
            entityType: 'StockTransfer',
            entityId: productId,
            details: `Transferred ${transferQty} units from warehouse ${fromWarehouseId} to ${toWarehouseId}`,
            ipAddress: req.ip
        }, { transaction });

        await transaction.commit();

        req.flash('success', 'Stock transferred successfully');
        res.redirect('/inventory/stock');
    } catch (error) {
        await transaction.rollback();
        throw error;
    }
}));

/**
 * GET /inventory/valuation - Stock valuation report
 */
router.get('/valuation', isAuthenticated, asyncHandler(async (req, res) => {
    const products = await Product.findAll({
        where: { isActive: true },
        include: [
            { model: ProductCategory, as: 'category' },
            { model: InventoryItem, as: 'inventoryItems', include: [{ model: Warehouse, as: 'warehouse' }] }
        ],
        order: [['name', 'ASC']]
    });

    // Calculate totals
    let totalItems = 0;
    let totalValue = 0;

    products.forEach(product => {
        const qty = (product.inventoryItems || []).reduce((sum, item) => sum + (item.quantity || 0), 0);
        totalItems += qty;
        totalValue += qty * (product.costPrice || 0);
    });

    res.render('inventory/valuation/index', {
        title: 'Stock Valuation',
        products,
        totalItems,
        totalValue,
        layout: 'layouts/main'
    });
}));

module.exports = router;

