/**
 * Reports Routes
 */

const express = require('express');
const router = express.Router();
const { isAuthenticated, hasPermission, hasModuleAccess } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

// Apply module access check
router.use(hasModuleAccess('reports'));

// Reports Dashboard
router.get('/', isAuthenticated, asyncHandler(async (req, res) => {
    res.render('reports/index', {
        title: 'Reports',
        layout: 'layouts/main'
    });
}));

// Financial Reports
router.get('/financial', isAuthenticated, hasPermission('reports.view'), asyncHandler(async (req, res) => {
    const { Invoice, PurchaseOrder } = require('../models');
    const { Op } = require('sequelize');

    // Simple P&L Logic: Income = Paid Invoices, Expenses = Approved Purchase Orders
    const currentYear = new Date().getFullYear();
    const startDate = new Date(currentYear, 0, 1);
    const endDate = new Date(currentYear, 11, 31);

    const [incomeData, expenseData] = await Promise.all([
        Invoice.findAll({
            where: {
                status: 'paid',
                invoiceDate: { [Op.between]: [startDate, endDate] }
            }
        }),
        PurchaseOrder.findAll({
            where: {
                status: 'approved', // Assuming approved POs are expenses for simplicity
                orderDate: { [Op.between]: [startDate, endDate] }
            }
        })
    ]);

    const totalIncome = incomeData.reduce((sum, inv) => sum + parseFloat(inv.total), 0);
    const totalExpenses = expenseData.reduce((sum, po) => sum + parseFloat(po.total), 0);
    const netProfit = totalIncome - totalExpenses;

    res.render('reports/financial', {
        title: 'Financial Reports',
        stats: { totalIncome, totalExpenses, netProfit, year: currentYear },
        layout: 'layouts/main'
    });
}));

// Sales Reports
router.get('/sales', isAuthenticated, hasPermission('reports.view'), asyncHandler(async (req, res) => {
    res.render('reports/sales', {
        title: 'Sales Reports',
        layout: 'layouts/main'
    });
}));

// Inventory Reports
router.get('/inventory', isAuthenticated, hasPermission('reports.view'), asyncHandler(async (req, res) => {
    res.render('reports/inventory', {
        title: 'Inventory Reports',
        layout: 'layouts/main'
    });
}));

// HR Reports
router.get('/hr', isAuthenticated, hasPermission('reports.view'), asyncHandler(async (req, res) => {
    res.render('reports/hr', {
        title: 'HR Reports',
        layout: 'layouts/main'
    });
}));

// Project Reports
router.get('/projects', isAuthenticated, hasPermission('reports.view'), asyncHandler(async (req, res) => {
    res.render('reports/projects', {
        title: 'Project Reports',
        layout: 'layouts/main'
    });
}));

module.exports = router;
