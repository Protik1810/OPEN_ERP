/**
 * Settings Routes
 */

const express = require('express');
const router = express.Router();
const { isAuthenticated, hasPermission, hasModuleAccess, isAdmin } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { User, Role, Permission, AuditLog } = require('../models');
const { PAGINATION } = require('../config/constants');

// Apply module access check
router.use(hasModuleAccess('settings'));

// Settings Dashboard
router.get('/', isAuthenticated, asyncHandler(async (req, res) => {
    res.render('settings/index', {
        title: 'Settings',
        layout: 'layouts/main'
    });
}));

// User Management
router.get('/users', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || PAGINATION.DEFAULT_PAGE_SIZE;
    const offset = (page - 1) * limit;

    const { count, rows: users } = await User.findAndCountAll({
        include: [{ model: Role, as: 'roles' }],
        limit,
        offset,
        order: [['createdAt', 'DESC']]
    });

    res.render('settings/users', {
        title: 'User Management',
        users,
        currentPage: page,
        totalPages: Math.ceil(count / limit),
        layout: 'layouts/main'
    });
}));

// Role Management
router.get('/roles', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    const roles = await Role.findAll({
        include: [{ model: Permission, as: 'permissions' }],
        order: [['level', 'DESC']]
    });

    res.render('settings/roles', {
        title: 'Role Management',
        roles,
        layout: 'layouts/main'
    });
}));

// Audit Logs
router.get('/audit-logs', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = 50;
    const offset = (page - 1) * limit;

    const { count, rows: logs } = await AuditLog.findAndCountAll({
        include: [{ model: User, as: 'user', attributes: ['firstName', 'lastName', 'email'] }],
        limit,
        offset,
        order: [['createdAt', 'DESC']]
    });

    res.render('settings/audit-logs', {
        title: 'Audit Logs',
        logs,
        currentPage: page,
        totalPages: Math.ceil(count / limit),
        layout: 'layouts/main'
    });
}));

// General Settings
router.get('/general', isAuthenticated, hasPermission('settings.view'), asyncHandler(async (req, res) => {
    res.render('settings/general', {
        title: 'General Settings',
        layout: 'layouts/main'
    });
}));

// Workflow Management
router.get('/workflows', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    const { Workflow } = require('../models');
    const workflows = await Workflow.findAll({
        order: [['createdAt', 'DESC']]
    });

    res.render('settings/workflows', {
        title: 'Workflow Management',
        workflows,
        layout: 'layouts/main'
    });
}));

// Create Workflow
router.post('/workflows', isAuthenticated, isAdmin, asyncHandler(async (req, res) => {
    const { Workflow } = require('../models');
    const { name, entityType, description } = req.body;
    
    // Parse steps from form
    const steps = [];
    if (req.body.steps) {
        Object.values(req.body.steps).forEach((step, index) => {
            if (step.role) {
                steps.push({ order: index + 1, role: step.role });
            }
        });
    }

    await Workflow.create({
        name,
        entityType,
        description,
        steps,
        createdById: req.user.id
    });

    req.flash('success', 'Workflow created successfully');
    res.redirect('/settings/workflows');
}));

module.exports = router;
