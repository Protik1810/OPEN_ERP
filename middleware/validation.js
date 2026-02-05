/**
 * Validation Middleware using express-validator
 */

const { body, param, query, validationResult } = require('express-validator');

/**
 * Handle validation results
 */
const handleValidation = (req, res, next) => {
    const errors = validationResult(req);
    
    if (!errors.isEmpty()) {
        const errorMessages = errors.array().map(err => err.msg);
        
        if (req.xhr || req.headers.accept?.includes('application/json')) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors.array()
            });
        }
        
        req.flash('error', errorMessages.join(', '));
        return res.redirect('back');
    }
    
    next();
};

/**
 * Common validation rules
 */
const commonRules = {
    // UUID validation
    uuid: (field) => param(field)
        .isUUID()
        .withMessage(`Invalid ${field} format`),
    
    // Email validation
    email: body('email')
        .trim()
        .isEmail()
        .normalizeEmail()
        .escape() // Sanitize
        .withMessage('Please enter a valid email address'),

    
    // Password validation
    password: body('password')
        .isLength({ min: 8 })
        .withMessage('Password must be at least 8 characters long')
        .matches(/[a-z]/)
        .withMessage('Password must contain at least one lowercase letter')
        .matches(/[A-Z]/)
        .withMessage('Password must contain at least one uppercase letter')
        .matches(/[0-9]/)
        .withMessage('Password must contain at least one number'),
    
    // Phone validation
    phone: body('phone')
        .optional({ checkFalsy: true })
        .matches(/^[+]?[(]?[0-9]{1,4}[)]?[-\s./0-9]*$/)
        .withMessage('Please enter a valid phone number'),
    
    // Decimal/currency validation
    currency: (field) => body(field)
        .optional({ checkFalsy: true })
        .isDecimal({ decimal_digits: '0,2' })
        .withMessage(`${field} must be a valid amount`),
    
    // Date validation
    date: (field) => body(field)
        .optional({ checkFalsy: true })
        .isISO8601()
        .withMessage(`${field} must be a valid date`),
    
    // Required date
    requiredDate: (field) => body(field)
        .notEmpty()
        .withMessage(`${field} is required`)
        .isISO8601()
        .withMessage(`${field} must be a valid date`),
    
    // Pagination
    page: query('page')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Page must be a positive integer'),
    
    limit: query('limit')
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage('Limit must be between 1 and 100')
};

// ==========================================
// USER VALIDATION
// ==========================================

const validateLogin = [
    body('email')
        .trim()
        .notEmpty()
        .withMessage('Email is required')
        .isEmail()
        .withMessage('Please enter a valid email address'),
    body('password')
        .notEmpty()
        .withMessage('Password is required'),
    handleValidation
];

const validateRegister = [
    body('username')
        .trim()
        .notEmpty()
        .withMessage('Username is required')
        .isLength({ min: 3, max: 50 })
        .withMessage('Username must be between 3 and 50 characters')
        .matches(/^[a-zA-Z0-9_]+$/)
        .withMessage('Username can only contain letters, numbers, and underscores'),
    body('email')
        .trim()
        .notEmpty()
        .withMessage('Email is required')
        .isEmail()
        .withMessage('Please enter a valid email address'),
    body('firstName')
        .trim()
        .notEmpty()
        .withMessage('First name is required')
        .isLength({ max: 50 })
        .withMessage('First name cannot exceed 50 characters'),
    body('lastName')
        .trim()
        .notEmpty()
        .withMessage('Last name is required')
        .isLength({ max: 50 })
        .withMessage('Last name cannot exceed 50 characters'),
    commonRules.password,
    body('confirmPassword')
        .custom((value, { req }) => {
            if (value !== req.body.password) {
                throw new Error('Passwords do not match');
            }
            return true;
        }),
    handleValidation
];

// ==========================================
// CUSTOMER VALIDATION
// ==========================================

const validateCustomer = [
    body('name')
        .trim()
        .notEmpty()
        .withMessage('Customer name is required')
        .isLength({ max: 200 })
        .withMessage('Customer name cannot exceed 200 characters')
        .escape(),
    body('email')
        .optional({ checkFalsy: true })
        .trim()
        .isEmail()
        .withMessage('Please enter a valid email address'),
    commonRules.phone,
    body('gstNumber')
        .optional({ checkFalsy: true })
        .matches(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/)
        .withMessage('Please enter a valid GST number'),
    body('panNumber')
        .optional({ checkFalsy: true })
        .matches(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/)
        .withMessage('Please enter a valid PAN number'),
    body('creditLimit')
        .optional({ checkFalsy: true })
        .isDecimal({ decimal_digits: '0,2' })
        .withMessage('Credit limit must be a valid amount'),
    body('paymentTerms')
        .optional({ checkFalsy: true })
        .isInt({ min: 0 })
        .withMessage('Payment terms must be a positive number'),
    handleValidation
];

// ==========================================
// INVOICE VALIDATION
// ==========================================

const validateInvoice = [
    body('customerId')
        .notEmpty()
        .withMessage('Customer is required')
        .isUUID()
        .withMessage('Invalid customer'),
    body('invoiceDate')
        .notEmpty()
        .withMessage('Invoice date is required')
        .isISO8601()
        .withMessage('Invalid invoice date'),
    body('dueDate')
        .notEmpty()
        .withMessage('Due date is required')
        .isISO8601()
        .withMessage('Invalid due date')
        .custom((value, { req }) => {
            if (new Date(value) < new Date(req.body.invoiceDate)) {
                throw new Error('Due date cannot be before invoice date');
            }
            return true;
        }),
    body('items')
        .notEmpty()
        .withMessage('At least one item is required'),
    handleValidation
];

// ==========================================
// PRODUCT VALIDATION
// ==========================================

const validateProduct = [
    body('sku')
        .trim()
        .notEmpty()
        .withMessage('SKU is required')
        .isLength({ max: 50 })
        .withMessage('SKU cannot exceed 50 characters'),
    body('name')
        .trim()
        .notEmpty()
        .withMessage('Product name is required')
        .isLength({ max: 200 })
        .withMessage('Product name cannot exceed 200 characters')
        .escape(),
    body('costPrice')
        .optional({ checkFalsy: true })
        .isDecimal({ decimal_digits: '0,2' })
        .withMessage('Cost price must be a valid amount'),
    body('sellingPrice')
        .optional({ checkFalsy: true })
        .isDecimal({ decimal_digits: '0,2' })
        .withMessage('Selling price must be a valid amount'),
    body('gstRate')
        .optional({ checkFalsy: true })
        .isDecimal({ decimal_digits: '0,2' })
        .withMessage('GST rate must be a valid percentage'),
    body('reorderLevel')
        .optional({ checkFalsy: true })
        .isInt({ min: 0 })
        .withMessage('Reorder level must be a positive number'),
    handleValidation
];

// ==========================================
// EMPLOYEE VALIDATION
// ==========================================

const validateEmployee = [
    body('firstName')
        .trim()
        .notEmpty()
        .withMessage('First name is required')
        .isLength({ max: 50 })
        .withMessage('First name cannot exceed 50 characters'),
    body('lastName')
        .trim()
        .notEmpty()
        .withMessage('Last name is required')
        .isLength({ max: 50 })
        .withMessage('Last name cannot exceed 50 characters'),
    body('email')
        .trim()
        .notEmpty()
        .withMessage('Email is required')
        .isEmail()
        .withMessage('Please enter a valid email address'),
    body('dateOfBirth')
        .optional({ checkFalsy: true })
        .isISO8601()
        .withMessage('Invalid date of birth'),
    body('joinDate')
        .optional({ checkFalsy: true })
        .isISO8601()
        .withMessage('Invalid join date'),
    body('basicSalary')
        .optional({ checkFalsy: true })
        .isDecimal({ decimal_digits: '0,2' })
        .withMessage('Basic salary must be a valid amount'),
    body('panNumber')
        .optional({ checkFalsy: true })
        .matches(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/)
        .withMessage('Please enter a valid PAN number'),
    body('aadharNumber')
        .optional({ checkFalsy: true })
        .matches(/^[0-9]{12}$/)
        .withMessage('Please enter a valid 12-digit Aadhar number'),
    handleValidation
];

// ==========================================
// PROJECT VALIDATION
// ==========================================

const validateProject = [
    body('name')
        .trim()
        .notEmpty()
        .withMessage('Project name is required')
        .isLength({ max: 200 })
        .withMessage('Project name cannot exceed 200 characters'),
    body('startDate')
        .optional({ checkFalsy: true })
        .isISO8601()
        .withMessage('Invalid start date'),
    body('endDate')
        .optional({ checkFalsy: true })
        .isISO8601()
        .withMessage('Invalid end date')
        .custom((value, { req }) => {
            if (value && req.body.startDate && new Date(value) < new Date(req.body.startDate)) {
                throw new Error('End date cannot be before start date');
            }
            return true;
        }),
    body('budgetAmount')
        .optional({ checkFalsy: true })
        .isDecimal({ decimal_digits: '0,2' })
        .withMessage('Budget amount must be a valid amount'),
    body('hourlyRate')
        .optional({ checkFalsy: true })
        .isDecimal({ decimal_digits: '0,2' })
        .withMessage('Hourly rate must be a valid amount'),
    handleValidation
];

// ==========================================
// TASK VALIDATION
// ==========================================

const validateTask = [
    body('name')
        .trim()
        .notEmpty()
        .withMessage('Task name is required')
        .isLength({ max: 200 })
        .withMessage('Task name cannot exceed 200 characters'),
    body('projectId')
        .notEmpty()
        .withMessage('Project is required')
        .isUUID()
        .withMessage('Invalid project'),
    body('estimatedHours')
        .optional({ checkFalsy: true })
        .isDecimal({ decimal_digits: '0,2' })
        .withMessage('Estimated hours must be a valid number'),
    handleValidation
];

module.exports = {
    handleValidation,
    commonRules,
    validateLogin,
    validateRegister,
    validateCustomer,
    validateInvoice,
    validateProduct,
    validateEmployee,
    validateProject,
    validateTask
};
