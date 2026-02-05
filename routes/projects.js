/**
 * Project Routes
 */

const express = require('express');
const router = express.Router();
const { isAuthenticated, hasPermission, hasModuleAccess } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { validateProject, validateTask } = require('../middleware/validation');
const { Project, Task, TimeEntry, Employee, Customer, Department } = require('../models');
const { Op } = require('sequelize');
const { sequelize } = require('../config/database');
const { PROJECT_STATUS, TASK_STATUS, PAGINATION } = require('../config/constants');

router.use(hasModuleAccess('projects'));

router.get('/', isAuthenticated, asyncHandler(async (req, res) => {
    const [totalProjects, activeProjects, completedProjects] = await Promise.all([
        Project.count(),
        Project.count({ where: { status: 'in_progress' } }),
        Project.count({ where: { status: 'completed' } })
    ]);

    res.render('projects/index', {
        title: 'Projects',
        stats: { totalProjects, activeProjects, completedProjects },
        layout: 'layouts/main'
    });
}));

// Global Task Board - All tasks across all projects
router.get('/tasks', isAuthenticated, asyncHandler(async (req, res) => {
    const tasks = await Task.findAll({
        include: [
            { model: Project, as: 'project' },
            { model: Employee, as: 'assignee' }
        ],
        order: [['createdAt', 'DESC']],
        limit: 100
    });

    res.render('projects/tasks/list', {
        title: 'All Tasks',
        project: null,
        tasks,
        layout: 'layouts/main'
    });
}));

// Time Entries - All time logged
router.get('/time-entries', isAuthenticated, asyncHandler(async (req, res) => {
    const timeEntries = await TimeEntry.findAll({
        include: [
            { model: Task, as: 'task' },
            { model: Project, as: 'project' }
        ],
        order: [['date', 'DESC']],
        limit: 100
    });

    res.render('projects/time-entries', {
        title: 'Time Entries',
        timeEntries,
        layout: 'layouts/main'
    });
}));

// Resource Allocation
router.get('/resources', isAuthenticated, asyncHandler(async (req, res) => {
    const employees = await Employee.findAll({
        where: { status: 'active' },
        include: [{ model: Department, as: 'department' }]
    });

    // Add utilization data (in production, calculate from time entries)
    const employeesWithUtilization = employees.map(emp => ({
        ...emp.toJSON(),
        utilization: Math.floor(Math.random() * 100),
        availableHours: 40 - Math.floor(Math.random() * 30),
        currentProject: 'Active Project'
    }));

    res.render('projects/resources', {
        title: 'Resource Allocation',
        employees: employeesWithUtilization,
        layout: 'layouts/main'
    });
}));

// Project Reports - Redirect to reports module
router.get('/reports', isAuthenticated, (req, res) => {
    res.redirect('/reports/projects');
});

// Project Billing - Generate invoices from time entries
router.get('/billing', isAuthenticated, asyncHandler(async (req, res) => {
    const { Invoice } = require('../models');
    
    // Get unbilled time entries
    const timeEntries = await TimeEntry.findAll({
        where: { isBilled: false },
        include: [
            { model: Task, as: 'task' },
            { model: Project, as: 'project' }
        ],
        order: [['date', 'DESC']],
        limit: 50
    });

    // Add amount calculation
    const entriesWithAmount = timeEntries.map(entry => ({
        ...entry.toJSON(),
        duration: entry.hours,
        rate: entry.hourlyRate || 500,
        amount: entry.hours * (entry.hourlyRate || 500)
    }));

    // Get recent project invoices
    const recentInvoices = await Invoice.findAll({
        order: [['createdAt', 'DESC']],
        limit: 5
    });

    res.render('projects/billing', {
        title: 'Project Billing',
        timeEntries: entriesWithAmount,
        recentInvoices,
        layout: 'layouts/main'
    });
}));

router.get('/gantt', isAuthenticated, asyncHandler(async (req, res) => {
    const projects = await Project.findAll({
        where: {
            status: { [Op.not]: 'completed' } // Show active projects
        },
        include: [{ model: Task, as: 'tasks' }],
        order: [['startDate', 'ASC']]
    });

    res.render('projects/gantt', {
        title: 'Project Gantt Chart',
        projects,
        layout: 'layouts/main'
    });
}));

router.get('/list', isAuthenticated, asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || PAGINATION.DEFAULT_PAGE_SIZE;
    const offset = (page - 1) * limit;

    const { count, rows: projects } = await Project.findAndCountAll({
        include: [{ model: Customer, as: 'customer' }],
        limit, offset,
        order: [['createdAt', 'DESC']]
    });

    res.render('projects/list', {
        title: 'All Projects', projects,
        currentPage: page, totalPages: Math.ceil(count / limit),
        layout: 'layouts/main'
    });
}));

router.get('/new', isAuthenticated, hasPermission('projects.create'), asyncHandler(async (req, res) => {
    const customers = await Customer.findAll({ where: { isActive: true } });
    const employees = await Employee.findAll({ where: { status: 'active' } });

    res.render('projects/form', {
        title: 'Create Project', project: null, customers, employees,
        layout: 'layouts/main'
    });
}));

router.post('/', isAuthenticated, hasPermission('projects.create'), validateProject, asyncHandler(async (req, res) => {
    const project = await Project.create({ ...req.body, createdById: req.user.id });
    req.flash('success', 'Project created');
    res.redirect(`/projects/${project.id}`);
}));

router.get('/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const project = await Project.findByPk(req.params.id, {
        include: [
            { model: Customer, as: 'customer' },
            { model: Task, as: 'tasks', include: [{ model: Employee, as: 'assignee' }] }
        ]
    });

    if (!project) {
        req.flash('error', 'Project not found');
        return res.redirect('/projects/list');
    }

    res.render('projects/view', { title: project.name, project, layout: 'layouts/main' });
}));

router.get('/:id/tasks', isAuthenticated, asyncHandler(async (req, res) => {
    const project = await Project.findByPk(req.params.id);
    const tasks = await Task.findAll({
        where: { projectId: req.params.id },
        include: [{ model: Employee, as: 'assignee' }],
        order: [['sortOrder', 'ASC']]
    });

    res.render('projects/tasks/list', { title: `${project.name} - Tasks`, project, tasks, layout: 'layouts/main' });
}));

router.post('/:id/tasks', isAuthenticated, hasPermission('projects.edit'), validateTask, asyncHandler(async (req, res) => {
    const task = await Task.create({ ...req.body, projectId: req.params.id, createdById: req.user.id });
    req.flash('success', 'Task created');
    res.redirect(`/projects/${req.params.id}/tasks`);
}));

router.get('/tasks/:taskId', isAuthenticated, asyncHandler(async (req, res) => {
    const task = await Task.findByPk(req.params.taskId, {
        include: [
            { model: Project, as: 'project' },
            { model: Employee, as: 'assignee' },
            { model: TimeEntry, as: 'timeEntries' }
        ]
    });

    if (!task) {
        req.flash('error', 'Task not found');
        return res.redirect('/projects/list');
    }

    res.render('projects/tasks/view', { title: task.name, task, layout: 'layouts/main' });
}));

// Update Task Status
router.put('/tasks/:taskId/status', isAuthenticated, asyncHandler(async (req, res) => {
    const task = await Task.findByPk(req.params.taskId);
    if (!task) return res.status(404).json({ success: false });
    
    await task.update({ status: req.body.status });
    if (req.body.status === 'done') await task.update({ completedAt: new Date() });

    // Handle form submit redirect vs ajax
    if (req.accepts('html')) {
        return res.redirect('back');
    }
    res.json({ success: true });
}));

// Log Time
router.post('/tasks/:taskId/time', isAuthenticated, asyncHandler(async (req, res) => {
    const task = await Task.findByPk(req.params.taskId);
    if (!task) {
        req.flash('error', 'Task not found');
        return res.redirect('back');
    }

    await TimeEntry.create({
        taskId: task.id,
        projectId: task.projectId,
        userId: req.user.id,
        date: req.body.date,
        duration: req.body.duration,
        description: req.body.description
    });

    req.flash('success', 'Time logged successfully');
    res.redirect(`/projects/tasks/${task.id}`);
}));

module.exports = router;
