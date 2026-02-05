/**
 * Dashboard Routes
 */

const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { 
    Invoice, Customer, SalesOrder, PurchaseOrder, 
    Employee, Project, Lead, Product, InventoryItem 
} = require('../models');
const { Op } = require('sequelize');
const { sequelize } = require('../config/database');

/**
 * GET /dashboard - Main dashboard
 */
router.get('/', isAuthenticated, asyncHandler(async (req, res) => {
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const startOfYear = new Date(today.getFullYear(), 0, 1);

    // Get counts for KPI cards
    const [
        totalCustomers,
        totalProducts,
        totalEmployees,
        activeProjects,
        pendingInvoices,
        pendingLeads,
        lowStockProducts
    ] = await Promise.all([
        Customer.count({ where: { isActive: true } }),
        Product.count({ where: { isActive: true } }),
        Employee.count({ where: { status: 'active' } }),
        Project.count({ where: { status: 'in_progress' } }),
        Invoice.count({ where: { status: { [Op.in]: ['pending', 'sent', 'overdue'] } } }),
        Lead.count({ where: { status: { [Op.in]: ['new', 'contacted'] } } }),
        Product.count({
            where: {
                isActive: true,
                trackInventory: true
            },
            include: [{
                model: InventoryItem,
                as: 'inventoryItems',
                where: sequelize.where(
                    sequelize.col('quantity'),
                    Op.lte,
                    sequelize.col('product.reorder_level')
                ),
                required: true
            }]
        }).catch(() => 0) // Handle case when tables don't exist yet
    ]);

    // Calculate revenue this month and year
    const revenueThisMonth = await Invoice.sum('totalAmount', {
        where: {
            status: 'paid',
            paidAt: { [Op.gte]: startOfMonth }
        }
    }) || 0;

    const revenueThisYear = await Invoice.sum('totalAmount', {
        where: {
            status: 'paid',
            paidAt: { [Op.gte]: startOfYear }
        }
    }) || 0;

    // Get recent invoices
    const recentInvoices = await Invoice.findAll({
        include: [{ model: Customer, as: 'customer' }],
        order: [['createdAt', 'DESC']],
        limit: 5
    });

    // Get recent sales orders
    const recentOrders = await SalesOrder.findAll({
        include: [{ model: Customer, as: 'customer' }],
        order: [['createdAt', 'DESC']],
        limit: 5
    });

    // Get pending approvals count
    const pendingPOs = await PurchaseOrder.count({
        where: { status: 'pending_approval' }
    });

    // Get upcoming tasks/projects
    const upcomingProjects = await Project.findAll({
        where: {
            status: 'in_progress',
            endDate: { [Op.gte]: today }
        },
        order: [['endDate', 'ASC']],
        limit: 5
    });

    res.render('dashboard/index', {
        title: 'Dashboard',
        stats: {
            totalCustomers,
            totalProducts,
            totalEmployees,
            activeProjects,
            pendingInvoices,
            pendingLeads,
            lowStockProducts,
            revenueThisMonth,
            revenueThisYear,
            pendingPOs
        },
        recentInvoices,
        recentOrders,
        upcomingProjects,
        layout: 'layouts/main'
    });
}));

/**
 * GET /dashboard/charts/revenue - Revenue chart data
 */
router.get('/charts/revenue', isAuthenticated, asyncHandler(async (req, res) => {
    const months = [];
    const revenue = [];
    const today = new Date();

    for (let i = 5; i >= 0; i--) {
        const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
        const endDate = new Date(today.getFullYear(), today.getMonth() - i + 1, 0);
        
        months.push(date.toLocaleString('default', { month: 'short' }));
        
        const monthRevenue = await Invoice.sum('totalAmount', {
            where: {
                status: 'paid',
                paidAt: {
                    [Op.gte]: date,
                    [Op.lte]: endDate
                }
            }
        }) || 0;
        
        revenue.push(monthRevenue);
    }

    res.json({ months, revenue });
}));

/**
 * GET /dashboard/charts/sales - Sales chart data
 */
router.get('/charts/sales', isAuthenticated, asyncHandler(async (req, res) => {
    const months = [];
    const orders = [];
    const today = new Date();

    for (let i = 5; i >= 0; i--) {
        const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
        const endDate = new Date(today.getFullYear(), today.getMonth() - i + 1, 0);
        
        months.push(date.toLocaleString('default', { month: 'short' }));
        
        const orderCount = await SalesOrder.count({
            where: {
                createdAt: {
                    [Op.gte]: date,
                    [Op.lte]: endDate
                }
            }
        });
        
        orders.push(orderCount);
    }

    res.json({ months, orders });
}));

/**
 * GET /dashboard/charts/leads - Leads pipeline data
 */
router.get('/charts/leads', isAuthenticated, asyncHandler(async (req, res) => {
    const pipeline = await Lead.findAll({
        attributes: [
            'status',
            [sequelize.fn('COUNT', sequelize.col('id')), 'count']
        ],
        group: ['status']
    });

    res.json(pipeline);
}));

/**
 * GET /dashboard/notifications - Get notifications
 */
router.get('/notifications', isAuthenticated, asyncHandler(async (req, res) => {
    // TODO: Implement notifications model
    const notifications = [];
    res.json(notifications);
}));

module.exports = router;
