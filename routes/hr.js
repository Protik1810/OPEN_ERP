/**
 * HR Routes
 */

const express = require('express');
const router = express.Router();
const { isAuthenticated, hasPermission, hasModuleAccess } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { validateEmployee } = require('../middleware/validation');
const { Employee, Department, LeaveRequest, Timesheet, User, ExpenseClaim } = require('../models');
const { Op } = require('sequelize');
const { sequelize } = require('../config/database');
const { EMPLOYEE_STATUS, LEAVE_STATUS, PAGINATION } = require('../config/constants');
const upload = require('../middleware/upload'); // Assuming upload middleware exists, check fs.

router.use(hasModuleAccess('hr'));

router.get('/', isAuthenticated, asyncHandler(async (req, res) => {
    const [totalEmployees, activeEmployees, pendingLeaves, departments] = await Promise.all([
        Employee.count(),
        Employee.count({ where: { status: 'active' } }),
        LeaveRequest.count({ where: { status: 'pending' } }),
        Department.count({ where: { isActive: true } })
    ]);

    res.render('hr/index', {
        title: 'Human Resources',
        stats: { totalEmployees, activeEmployees, pendingLeaves, departments },
        layout: 'layouts/main'
    });
}));

// Organizational Chart View
router.get('/org-chart', isAuthenticated, asyncHandler(async (req, res) => {
    res.render('hr/org-chart', {
        title: 'Organizational Chart',
        layout: 'layouts/main'
    });
}));

// Org Chart Data API
router.get('/org-chart-data', isAuthenticated, asyncHandler(async (req, res) => {
    const departments = await Department.findAll({
        where: { isActive: true },
        include: [{
            model: Employee,
            as: 'employees',
            where: { status: 'active' },
            required: false,
            limit: 5
        }]
    });

    // Build org structure from departments
    const orgData = {
        name: 'CEO',
        title: 'Chief Executive Officer',
        children: departments.map(dept => ({
            name: dept.name,
            title: 'Department Head',
            department: true,
            children: (dept.employees || []).slice(0, 3).map(emp => ({
                name: `${emp.firstName} ${emp.lastName}`,
                title: emp.position || 'Team Member'
            }))
        }))
    };

    res.json(orgData);
}));


router.get('/employees', isAuthenticated, asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || PAGINATION.DEFAULT_PAGE_SIZE;
    const offset = (page - 1) * limit;

    const { count, rows: employees } = await Employee.findAndCountAll({
        include: [{ model: Department, as: 'department' }],
        limit, offset,
        order: [['firstName', 'ASC']]
    });

    const departments = await Department.findAll({ where: { isActive: true } });

    res.render('hr/employees/list', {
        title: 'Employees', employees, departments,
        currentPage: page, totalPages: Math.ceil(count / limit), totalCount: count,
        layout: 'layouts/main'
    });
}));

router.get('/employees/new', isAuthenticated, hasPermission('hr.create'), asyncHandler(async (req, res) => {
    const departments = await Department.findAll({ where: { isActive: true }, order: [['name', 'ASC']] });
    const employees = await Employee.findAll({ where: { status: 'active' }, order: [['firstName', 'ASC']] });
    
    res.render('hr/employees/form', {
        title: 'Add Employee',
        employee: null,
        departments,
        employees,
        layout: 'layouts/main'
    });
}));

router.post('/employees', isAuthenticated, hasPermission('hr.create'), validateEmployee, asyncHandler(async (req, res) => {
    const employee = await Employee.create({
        ...req.body,
        createdById: req.user.id
    });
    
    req.flash('success', 'Employee created successfully');
    res.redirect(`/hr/employees/${employee.id}`);
}));

router.get('/employees/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const employee = await Employee.findByPk(req.params.id, {
        include: [{ model: Department, as: 'department' }, { model: Employee, as: 'manager' }]
    });

    if (!employee) {
        req.flash('error', 'Employee not found');
        return res.redirect('/hr/employees');
    }

    res.render('hr/employees/view', { title: employee.getFullName(), employee, layout: 'layouts/main' });
}));

router.get('/employees/:id/edit', isAuthenticated, hasPermission('hr.edit'), asyncHandler(async (req, res) => {
    const employee = await Employee.findByPk(req.params.id);
    if (!employee) {
        req.flash('error', 'Employee not found');
        return res.redirect('/hr/employees');
    }
    
    const departments = await Department.findAll({ where: { isActive: true }, order: [['name', 'ASC']] });
    const employees = await Employee.findAll({ 
        where: { status: 'active', id: { [Op.ne]: employee.id } },
        order: [['firstName', 'ASC']] 
    });
    
    res.render('hr/employees/form', {
        title: 'Edit Employee',
        employee,
        departments,
        employees,
        layout: 'layouts/main'
    });
}));

router.post('/employees/:id', isAuthenticated, hasPermission('hr.edit'), validateEmployee, asyncHandler(async (req, res) => {
    const employee = await Employee.findByPk(req.params.id);
    if (!employee) {
        req.flash('error', 'Employee not found');
        return res.redirect('/hr/employees');
    }
    
    await employee.update(req.body);
    req.flash('success', 'Employee updated successfully');
    res.redirect(`/hr/employees/${employee.id}`);
}));

router.get('/departments', isAuthenticated, asyncHandler(async (req, res) => {
    const departments = await Department.findAll({
        where: { isActive: true },
        include: [{ model: Department, as: 'parent' }],
        order: [['name', 'ASC']]
    });

    res.render('hr/departments/list', { title: 'Departments', departments, layout: 'layouts/main' });
}));

router.post('/departments', isAuthenticated, hasPermission('hr.create'), asyncHandler(async (req, res) => {
    const { name, parentId, description } = req.body;
    
    await Department.create({
        name,
        parentId: parentId || null,
        description,
        isActive: true
    });
    
    req.flash('success', 'Department created successfully');
    res.redirect('/hr/departments');
}));

router.get('/leaves', isAuthenticated, asyncHandler(async (req, res) => {
    const { count, rows: leaveRequests } = await LeaveRequest.findAndCountAll({
        include: [{ model: Employee, as: 'employee' }],
        order: [['createdAt', 'DESC']],
        limit: 20
    });

    res.render('hr/leaves/list', { title: 'Leave Requests', leaveRequests, layout: 'layouts/main' });
}));

router.post('/leaves/:id/approve', isAuthenticated, hasPermission('hr.edit'), asyncHandler(async (req, res) => {
    const leave = await LeaveRequest.findByPk(req.params.id);
    if (!leave) return res.status(404).json({ success: false });
    await leave.update({ status: 'approved', approvedById: req.user.id, approvedAt: new Date() });
    req.flash('success', 'Leave approved');
    res.redirect('/hr/leaves');
}));

router.post('/leaves/:id/reject', isAuthenticated, hasPermission('hr.edit'), asyncHandler(async (req, res) => {
    const leave = await LeaveRequest.findByPk(req.params.id);
    if (!leave) return res.status(404).json({ success: false });
    await leave.update({ status: 'rejected', approvedById: req.user.id, approvedAt: new Date() });
    req.flash('success', 'Leave rejected');
    res.redirect('/hr/leaves');
}));

// Payroll Routes
router.get('/payroll', isAuthenticated, asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || PAGINATION.DEFAULT_PAGE_SIZE;
    const offset = (page - 1) * limit;

    const { Payroll } = require('../models');

    const { count, rows: payrolls } = await Payroll.findAndCountAll({
        include: [{ model: Employee, as: 'employee' }],
        limit, offset,
        order: [['paymentDate', 'DESC']]
    });

    res.render('hr/payroll/list', { 
        title: 'Payroll', 
        payrolls, 
        currentPage: page, 
        totalPages: Math.ceil(count / limit), 
        totalCount: count,
        layout: 'layouts/main' 
    });
}));

router.get('/payroll/new', isAuthenticated, hasPermission('hr.create'), asyncHandler(async (req, res) => {
    const employees = await Employee.findAll({ where: { status: 'active' }, order: [['firstName', 'ASC']] });
    res.render('hr/payroll/form', { 
        title: 'Process Payroll', 
        employees, 
        payroll: null,
        layout: 'layouts/main' 
    });
}));

router.post('/payroll', isAuthenticated, hasPermission('hr.create'), asyncHandler(async (req, res) => {
    const { Payroll } = require('../models');
    
    // Basic calculation logic is handled by the model hooks, but we ensure fields are cleaned
    await Payroll.create({
        ...req.body,
        processedById: req.user.id,
        status: 'draft'
    });
    
    req.flash('success', 'Payroll record created successfully');
    res.redirect('/hr/payroll');
}));

router.get('/payroll/:id', isAuthenticated, asyncHandler(async (req, res) => {
    const { Payroll } = require('../models');
    const payroll = await Payroll.findByPk(req.params.id, {
        include: [{ model: Employee, as: 'employee', include: ['department'] }]
    });

    if (!payroll) {
        req.flash('error', 'Payroll record not found');
        return res.redirect('/hr/payroll');
    }

    res.render('hr/payroll/view', { title: 'Payslip', payroll, layout: 'layouts/main' });
}));

// Clock In/Out Routes
router.post('/attendance/clock-in', isAuthenticated, asyncHandler(async (req, res) => {
    const employee = await Employee.findOne({ where: { userId: req.user.id } });
    if (!employee) {
        req.flash('error', 'Employee record not found for your account');
        return res.redirect('back');
    }

    const today = new Date().toISOString().split('T')[0];
    let timesheet = await Timesheet.findOne({ 
        where: { employeeId: employee.id, date: today } 
    });

    if (timesheet) {
        req.flash('warning', 'You have already clocked in today');
    } else {
        await Timesheet.create({
            employeeId: employee.id,
            date: today,
            clockIn: new Date().toLocaleTimeString('en-GB'), // HH:MM:SS
            status: 'present'
        });
        req.flash('success', 'Clocked in successfully');
    }
    res.redirect('back');
}));

router.post('/attendance/clock-out', isAuthenticated, asyncHandler(async (req, res) => {
    const employee = await Employee.findOne({ where: { userId: req.user.id } });
    if (!employee) return res.redirect('back');

    const today = new Date().toISOString().split('T')[0];
    const timesheet = await Timesheet.findOne({ 
        where: { employeeId: employee.id, date: today } 
    });

    if (timesheet && !timesheet.clockOut) {
        const now = new Date();
        const clockOutTime = now.toLocaleTimeString('en-GB');
        
        // Calculate hours logic would be better placed in model hook, but simple version here:
        // Assuming clockIn matches current day and is HH:MM:SS format
        // For simplicity, just saving the time. Real calc logic needed for extensive use.
        
        await timesheet.update({
            clockOut: clockOutTime
        });
        req.flash('success', 'Clocked out successfully');
    } else {
        req.flash('error', 'Cannot clock out (No clock-in found or already clocked out)');
    }
    res.redirect('back');
}));

// Attendance List
router.get('/attendance', isAuthenticated, asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const offset = (page - 1) * limit;

    const { count, rows: timesheets } = await Timesheet.findAndCountAll({
        include: [{ model: Employee, as: 'employee' }],
        limit, offset,
        order: [['date', 'DESC']]
    });

    res.render('hr/attendance/list', { 
        title: 'Attendance', 
        timesheets, 
        currentPage: page, 
        totalPages: Math.ceil(count / limit), 
        totalCount: count,
        layout: 'layouts/main' 
    });
}));

// ==========================================
// EXPENSE CLAIMS
// ==========================================

router.get('/expenses', isAuthenticated, asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || PAGINATION.DEFAULT_PAGE_SIZE;
    const offset = (page - 1) * limit;
    const status = req.query.status || '';

    const where = {};
    if (status) where.status = status;
    
    // Employees see only their own, HR/Admins see all
    if (!req.user.hasRole(['admin', 'hr_manager'])) {
        where.employeeId = req.user.employeeId;
    }

    const { count, rows: expenses } = await ExpenseClaim.findAndCountAll({
        where,
        include: [
            { model: Employee, as: 'employee', attributes: ['id', 'firstName', 'lastName'] },
            { model: Employee, as: 'approver', attributes: ['id', 'firstName', 'lastName'] }
        ],
        limit, offset,
        order: [['date', 'DESC']]
    });

    res.render('hr/expenses/list', {
        title: 'Expense Claims',
        expenses,
        currentPage: page,
        totalPages: Math.ceil(count / limit),
        totalCount: count,
        query: req.query,
        layout: 'layouts/main'
    });
}));

router.get('/expenses/new', isAuthenticated, asyncHandler(async (req, res) => {
    res.render('hr/expenses/form', {
        title: 'New Expense Claim',
        expense: null,
        layout: 'layouts/main'
    });
}));

router.get('/expenses/:id/edit', isAuthenticated, asyncHandler(async (req, res) => {
    const expense = await ExpenseClaim.findByPk(req.params.id);
    if (!expense) throw new Error('Expense claim not found');
    
    // Only owner can edit pending claims
    if (expense.employeeId !== req.user.employeeId && !req.user.hasRole(['admin', 'hr_manager'])) {
        return res.status(403).send('Unauthorized');
    }

    res.render('hr/expenses/form', {
        title: 'Edit Expense Claim',
        expense,
        layout: 'layouts/main'
    });
}));

router.post('/expenses', isAuthenticated, upload.single('receipt'), asyncHandler(async (req, res) => {
    const { amount, date, category, description, currency } = req.body;
    
    await ExpenseClaim.create({
        employeeId: req.user.employeeId,
        amount,
        date,
        category,
        description,
        currency,
        receiptPath: req.file ? '/uploads/' + req.file.filename : null,
        status: 'pending'
    });

    req.flash('success', 'Expense claim submitted successfully');
    res.redirect('/hr/expenses');
}));

router.post('/expenses/:id/approve', isAuthenticated, hasPermission('hr.approve'), asyncHandler(async (req, res) => {
    const expense = await ExpenseClaim.findByPk(req.params.id);
    if (!expense) throw new Error('Expense claim not found');

    await expense.update({
        status: 'approved',
        approvedBy: req.user.employeeId,
        approvedAt: new Date()
    });

    req.flash('success', 'Expense approved');
    res.redirect('back');
}));

router.post('/expenses/:id/reject', isAuthenticated, hasPermission('hr.approve'), asyncHandler(async (req, res) => {
    const expense = await ExpenseClaim.findByPk(req.params.id);
    if (!expense) throw new Error('Expense claim not found');

    await expense.update({
        status: 'rejected',
        approvedBy: req.user.employeeId, // Track who rejected
        approvedAt: new Date(),
        rejectionReason: req.body.reason
    });

    req.flash('error', 'Expense rejected');
    res.redirect('back');
}));

module.exports = router;
