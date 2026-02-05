/**
 * Application Constants
 */

module.exports = {
    // Pagination
    PAGINATION: {
        DEFAULT_PAGE_SIZE: parseInt(process.env.DEFAULT_PAGE_SIZE) || 20,
        MAX_PAGE_SIZE: parseInt(process.env.MAX_PAGE_SIZE) || 100
    },

    // User Roles
    ROLES: {
        SUPER_ADMIN: 'super_admin',
        ADMIN: 'admin',
        MANAGER: 'manager',
        ACCOUNTANT: 'accountant',
        SALES_REP: 'sales_rep',
        HR_MANAGER: 'hr_manager',
        PROJECT_MANAGER: 'project_manager',
        EMPLOYEE: 'employee',
        USER: 'user'
    },

    // Modules
    MODULES: {
        DASHBOARD: 'dashboard',
        FINANCE: 'finance',
        INVENTORY: 'inventory',
        SALES: 'sales',
        HR: 'hr',
        PROJECTS: 'projects',
        REPORTS: 'reports',
        SETTINGS: 'settings'
    },

    // Permission Types
    PERMISSIONS: {
        // Finance
        FINANCE_VIEW: 'finance.view',
        FINANCE_CREATE: 'finance.create',
        FINANCE_EDIT: 'finance.edit',
        FINANCE_DELETE: 'finance.delete',
        FINANCE_APPROVE: 'finance.approve',
        
        // Inventory
        INVENTORY_VIEW: 'inventory.view',
        INVENTORY_CREATE: 'inventory.create',
        INVENTORY_EDIT: 'inventory.edit',
        INVENTORY_DELETE: 'inventory.delete',
        
        // Sales
        SALES_VIEW: 'sales.view',
        SALES_CREATE: 'sales.create',
        SALES_EDIT: 'sales.edit',
        SALES_DELETE: 'sales.delete',
        
        // HR
        HR_VIEW: 'hr.view',
        HR_CREATE: 'hr.create',
        HR_EDIT: 'hr.edit',
        HR_DELETE: 'hr.delete',
        HR_PAYROLL: 'hr.payroll',
        
        // Projects
        PROJECTS_VIEW: 'projects.view',
        PROJECTS_CREATE: 'projects.create',
        PROJECTS_EDIT: 'projects.edit',
        PROJECTS_DELETE: 'projects.delete',
        
        // Reports
        REPORTS_VIEW: 'reports.view',
        REPORTS_EXPORT: 'reports.export',
        
        // Settings
        SETTINGS_VIEW: 'settings.view',
        SETTINGS_EDIT: 'settings.edit',
        USERS_MANAGE: 'users.manage',
        ROLES_MANAGE: 'roles.manage'
    },

    // Invoice Status
    INVOICE_STATUS: {
        DRAFT: 'draft',
        PENDING: 'pending',
        SENT: 'sent',
        PARTIALLY_PAID: 'partially_paid',
        PAID: 'paid',
        OVERDUE: 'overdue',
        CANCELLED: 'cancelled'
    },

    // Purchase Order Status
    PO_STATUS: {
        DRAFT: 'draft',
        PENDING_APPROVAL: 'pending_approval',
        APPROVED: 'approved',
        ORDERED: 'ordered',
        PARTIALLY_RECEIVED: 'partially_received',
        RECEIVED: 'received',
        CANCELLED: 'cancelled'
    },

    // Sales Order Status
    SO_STATUS: {
        DRAFT: 'draft',
        CONFIRMED: 'confirmed',
        PROCESSING: 'processing',
        SHIPPED: 'shipped',
        DELIVERED: 'delivered',
        CANCELLED: 'cancelled'
    },

    // Lead Status
    LEAD_STATUS: {
        NEW: 'new',
        CONTACTED: 'contacted',
        QUALIFIED: 'qualified',
        PROPOSAL: 'proposal',
        NEGOTIATION: 'negotiation',
        WON: 'won',
        LOST: 'lost'
    },

    // Employee Status
    EMPLOYEE_STATUS: {
        ACTIVE: 'active',
        ON_LEAVE: 'on_leave',
        TERMINATED: 'terminated',
        RESIGNED: 'resigned'
    },

    // Leave Status
    LEAVE_STATUS: {
        PENDING: 'pending',
        APPROVED: 'approved',
        REJECTED: 'rejected',
        CANCELLED: 'cancelled'
    },

    // Project Status
    PROJECT_STATUS: {
        PLANNING: 'planning',
        IN_PROGRESS: 'in_progress',
        ON_HOLD: 'on_hold',
        COMPLETED: 'completed',
        CANCELLED: 'cancelled'
    },

    // Task Status
    TASK_STATUS: {
        TODO: 'todo',
        IN_PROGRESS: 'in_progress',
        REVIEW: 'review',
        DONE: 'done',
        BLOCKED: 'blocked'
    },

    // Task Priority
    TASK_PRIORITY: {
        LOW: 'low',
        MEDIUM: 'medium',
        HIGH: 'high',
        URGENT: 'urgent'
    },

    // Account Types (Chart of Accounts)
    ACCOUNT_TYPES: {
        ASSET: 'asset',
        LIABILITY: 'liability',
        EQUITY: 'equity',
        REVENUE: 'revenue',
        EXPENSE: 'expense'
    },

    // Payment Methods
    PAYMENT_METHODS: {
        CASH: 'cash',
        CHECK: 'check',
        BANK_TRANSFER: 'bank_transfer',
        CREDIT_CARD: 'credit_card',
        UPI: 'upi',
        OTHER: 'other'
    },

    // Inventory Valuation Methods
    VALUATION_METHODS: {
        FIFO: 'fifo',
        LIFO: 'lifo',
        WEIGHTED_AVERAGE: 'weighted_average'
    },

    // Date Formats
    DATE_FORMATS: {
        DISPLAY: 'DD/MM/YYYY',
        DATABASE: 'YYYY-MM-DD',
        DATETIME: 'DD/MM/YYYY HH:mm:ss'
    },

    // Currency
    DEFAULT_CURRENCY: 'INR',
    CURRENCY_SYMBOL: '₹'
};
