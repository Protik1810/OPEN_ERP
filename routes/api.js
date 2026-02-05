/**
 * API Routes
 */

const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { Customer, Product, Vendor, Employee, Project } = require('../models');
const { Op } = require('sequelize');

// Search customers
router.get('/customers/search', isAuthenticated, asyncHandler(async (req, res) => {
    const { q } = req.query;
    const customers = await Customer.findAll({
        where: {
            isActive: true,
            [Op.or]: [
                { name: { [Op.iLike]: `%${q}%` } },
                { email: { [Op.iLike]: `%${q}%` } }
            ]
        },
        limit: 10
    });
    res.json(customers);
}));

// Search products
router.get('/products/search', isAuthenticated, asyncHandler(async (req, res) => {
    const { q } = req.query;
    const products = await Product.findAll({
        where: {
            isActive: true,
            [Op.or]: [
                { name: { [Op.iLike]: `%${q}%` } },
                { sku: { [Op.iLike]: `%${q}%` } }
            ]
        },
        limit: 10
    });
    res.json(products);
}));

// Get product details
router.get('/products/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ error: 'Not found' });
    res.json(product);
}));

// Search vendors
router.get('/vendors/search', isAuthenticated, asyncHandler(async (req, res) => {
    const { q } = req.query;
    const vendors = await Vendor.findAll({
        where: {
            isActive: true,
            [Op.or]: [
                { name: { [Op.iLike]: `%${q}%` } },
                { email: { [Op.iLike]: `%${q}%` } }
            ]
        },
        limit: 10
    });
    res.json(vendors);
}));

// Search employees
router.get('/employees/search', isAuthenticated, asyncHandler(async (req, res) => {
    const { q } = req.query;
    const employees = await Employee.findAll({
        where: {
            status: 'active',
            [Op.or]: [
                { firstName: { [Op.iLike]: `%${q}%` } },
                { lastName: { [Op.iLike]: `%${q}%` } },
                { email: { [Op.iLike]: `%${q}%` } }
            ]
        },
        limit: 10
    });
    res.json(employees);
}));

// Dashboard data
router.get('/dashboard/stats', isAuthenticated, asyncHandler(async (req, res) => {
    const [customers, products, employees, projects] = await Promise.all([
        Customer.count({ where: { isActive: true } }),
        Product.count({ where: { isActive: true } }),
        Employee.count({ where: { status: 'active' } }),
        Project.count({ where: { status: 'in_progress' } })
    ]);
    res.json({ customers, products, employees, projects });
}));

module.exports = router;
