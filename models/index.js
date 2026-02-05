/**
 * Database Models Index
 * Central export point for all Sequelize models
 */

const { sequelize } = require('../config/database');
const { DataTypes } = require('sequelize');

// Import model definitions
const UserModel = require('./User');
const RoleModel = require('./Role');
const PermissionModel = require('./Permission');
const AuditLogModel = require('./AuditLog');
const CustomerModel = require('./Customer');
const VendorModel = require('./Vendor');
const ProductModel = require('./Product');
const ProductCategoryModel = require('./ProductCategory');
const WarehouseModel = require('./Warehouse');
const InventoryItemModel = require('./InventoryItem');
const AccountModel = require('./Account');
const JournalEntryModel = require('./JournalEntry');
const InvoiceModel = require('./Invoice');
const InvoiceLineModel = require('./InvoiceLine');
const PaymentModel = require('./Payment');
const PurchaseOrderModel = require('./PurchaseOrder');
const PurchaseOrderLineModel = require('./PurchaseOrderLine');
const LeadModel = require('./Lead');
const OpportunityModel = require('./Opportunity');
const SalesOrderModel = require('./SalesOrder');
const SalesOrderLineModel = require('./SalesOrderLine');
const EmployeeModel = require('./Employee');
const DepartmentModel = require('./Department');
const LeaveRequestModel = require('./LeaveRequest');
const TimesheetModel = require('./Timesheet');
const ProjectModel = require('./Project');
const TaskModel = require('./Task');
const TimeEntryModel = require('./TimeEntry');
const NotificationModel = require('./Notification');
const WorkflowModel = require('./Workflow');
const WorkflowInstanceModel = require('./WorkflowInstance');
const DocumentUploadModel = require('./DocumentUpload');
const ExpenseClaimModel = require('./ExpenseClaim');

// Initialize models
const User = UserModel(sequelize, DataTypes);
const Role = RoleModel(sequelize, DataTypes);
const Permission = PermissionModel(sequelize, DataTypes);
const AuditLog = AuditLogModel(sequelize, DataTypes);
const Customer = CustomerModel(sequelize, DataTypes);
const Vendor = VendorModel(sequelize, DataTypes);
const Product = ProductModel(sequelize, DataTypes);
const ProductCategory = ProductCategoryModel(sequelize, DataTypes);
const Warehouse = WarehouseModel(sequelize, DataTypes);
const InventoryItem = InventoryItemModel(sequelize, DataTypes);
const Account = AccountModel(sequelize, DataTypes);
const JournalEntry = JournalEntryModel(sequelize, DataTypes);
const Invoice = InvoiceModel(sequelize, DataTypes);
const InvoiceLine = InvoiceLineModel(sequelize, DataTypes);
const Payment = PaymentModel(sequelize, DataTypes);
const PurchaseOrder = PurchaseOrderModel(sequelize, DataTypes);
const PurchaseOrderLine = PurchaseOrderLineModel(sequelize, DataTypes);
const Lead = LeadModel(sequelize, DataTypes);
const Opportunity = OpportunityModel(sequelize, DataTypes);
const SalesOrder = SalesOrderModel(sequelize, DataTypes);
const SalesOrderLine = SalesOrderLineModel(sequelize, DataTypes);
const Employee = EmployeeModel(sequelize, DataTypes);
const Department = DepartmentModel(sequelize, DataTypes);
const LeaveRequest = LeaveRequestModel(sequelize, DataTypes);
const Timesheet = TimesheetModel(sequelize, DataTypes);
const Project = ProjectModel(sequelize, DataTypes);
const Task = TaskModel(sequelize, DataTypes);
const TimeEntry = TimeEntryModel(sequelize, DataTypes);
const Notification = NotificationModel(sequelize, DataTypes);
const Workflow = WorkflowModel(sequelize, DataTypes);
const WorkflowInstance = WorkflowInstanceModel(sequelize, DataTypes);
const DocumentUpload = DocumentUploadModel(sequelize, DataTypes);
const ExpenseClaim = ExpenseClaimModel(sequelize, DataTypes);

// =====================
// ASSOCIATIONS
// =====================

// User - Role (Many-to-Many)
User.belongsToMany(Role, { through: 'user_roles', as: 'roles', foreignKey: 'user_id' });
Role.belongsToMany(User, { through: 'user_roles', as: 'users', foreignKey: 'role_id' });

// User - Notification
User.hasMany(Notification, { as: 'notifications', foreignKey: 'userId', onDelete: 'CASCADE' });
Notification.belongsTo(User, { as: 'user', foreignKey: 'userId' });

// Role - Permission (Many-to-Many)
Role.belongsToMany(Permission, { through: 'role_permissions', as: 'permissions', foreignKey: 'role_id' });
Permission.belongsToMany(Role, { through: 'role_permissions', as: 'roles', foreignKey: 'permission_id' });

// Audit Log - User
AuditLog.belongsTo(User, { as: 'user', foreignKey: 'user_id' });
User.hasMany(AuditLog, { as: 'auditLogs', foreignKey: 'user_id' });

// Customer - Invoices
Customer.hasMany(Invoice, { as: 'invoices', foreignKey: 'customer_id' });
Invoice.belongsTo(Customer, { as: 'customer', foreignKey: 'customer_id' });

// Customer - Sales Orders
Customer.hasMany(SalesOrder, { as: 'salesOrders', foreignKey: 'customer_id' });
SalesOrder.belongsTo(Customer, { as: 'customer', foreignKey: 'customer_id' });

// Vendor - Purchase Orders
Vendor.hasMany(PurchaseOrder, { as: 'purchaseOrders', foreignKey: 'vendor_id' });
PurchaseOrder.belongsTo(Vendor, { as: 'vendor', foreignKey: 'vendor_id' });

// Product - Category
ProductCategory.hasMany(Product, { as: 'products', foreignKey: 'category_id' });
Product.belongsTo(ProductCategory, { as: 'category', foreignKey: 'category_id' });

// Product - Inventory Items
Product.hasMany(InventoryItem, { as: 'inventoryItems', foreignKey: 'product_id' });
InventoryItem.belongsTo(Product, { as: 'product', foreignKey: 'product_id' });

// Warehouse - Inventory Items
Warehouse.hasMany(InventoryItem, { as: 'inventoryItems', foreignKey: 'warehouse_id' });
InventoryItem.belongsTo(Warehouse, { as: 'warehouse', foreignKey: 'warehouse_id' });

// Invoice - Invoice Lines
Invoice.hasMany(InvoiceLine, { as: 'lines', foreignKey: 'invoice_id', onDelete: 'CASCADE' });
InvoiceLine.belongsTo(Invoice, { as: 'invoice', foreignKey: 'invoice_id' });

// Invoice Line - Product
InvoiceLine.belongsTo(Product, { as: 'product', foreignKey: 'product_id' });
Product.hasMany(InvoiceLine, { as: 'invoiceLines', foreignKey: 'product_id' });

// Invoice - Payments
Invoice.hasMany(Payment, { as: 'payments', foreignKey: 'invoice_id' });
Payment.belongsTo(Invoice, { as: 'invoice', foreignKey: 'invoice_id' });

// Purchase Order - Lines
PurchaseOrder.hasMany(PurchaseOrderLine, { as: 'lines', foreignKey: 'purchase_order_id', onDelete: 'CASCADE' });
PurchaseOrderLine.belongsTo(PurchaseOrder, { as: 'purchaseOrder', foreignKey: 'purchase_order_id' });

// Purchase Order Line - Product
PurchaseOrderLine.belongsTo(Product, { as: 'product', foreignKey: 'product_id' });
Product.hasMany(PurchaseOrderLine, { as: 'purchaseOrderLines', foreignKey: 'product_id' });

// Sales Order - Lines
SalesOrder.hasMany(SalesOrderLine, { as: 'lines', foreignKey: 'sales_order_id', onDelete: 'CASCADE' });
SalesOrderLine.belongsTo(SalesOrder, { as: 'salesOrder', foreignKey: 'sales_order_id' });

// Sales Order Line - Product
SalesOrderLine.belongsTo(Product, { as: 'product', foreignKey: 'product_id' });
Product.hasMany(SalesOrderLine, { as: 'salesOrderLines', foreignKey: 'product_id' });

// Lead - Customer (conversion)
Lead.belongsTo(Customer, { as: 'convertedCustomer', foreignKey: 'converted_customer_id' });

// Lead - Opportunity
Lead.hasOne(Opportunity, { as: 'opportunity', foreignKey: 'lead_id' });
Opportunity.belongsTo(Lead, { as: 'lead', foreignKey: 'lead_id' });

// Opportunity - Customer
Opportunity.belongsTo(Customer, { as: 'customer', foreignKey: 'customer_id' });
Customer.hasMany(Opportunity, { as: 'opportunities', foreignKey: 'customer_id' });

// Employee - Department
Department.hasMany(Employee, { as: 'employees', foreignKey: 'department_id' });
Employee.belongsTo(Department, { as: 'department', foreignKey: 'department_id' });

// Employee - User (optional link)
Employee.belongsTo(User, { as: 'user', foreignKey: 'user_id' });
User.hasOne(Employee, { as: 'employee', foreignKey: 'user_id' });

// Employee - Manager (self-reference)
Employee.belongsTo(Employee, { as: 'manager', foreignKey: 'manager_id' });
Employee.hasMany(Employee, { as: 'subordinates', foreignKey: 'manager_id' });

// Leave Request - Employee
Employee.hasMany(LeaveRequest, { as: 'leaveRequests', foreignKey: 'employee_id' });
LeaveRequest.belongsTo(Employee, { as: 'employee', foreignKey: 'employee_id' });

// Timesheet - Employee
Employee.hasMany(Timesheet, { as: 'timesheets', foreignKey: 'employee_id' });
Timesheet.belongsTo(Employee, { as: 'employee', foreignKey: 'employee_id' });

// Expense Claim - Employee
Employee.hasMany(ExpenseClaim, { as: 'expenseClaims', foreignKey: 'employee_id' });
ExpenseClaim.belongsTo(Employee, { as: 'employee', foreignKey: 'employee_id' });

// Expense Claim - Approver
ExpenseClaim.belongsTo(Employee, { as: 'approver', foreignKey: 'approved_by' });

// Project - Tasks
Project.hasMany(Task, { as: 'tasks', foreignKey: 'project_id' });
Task.belongsTo(Project, { as: 'project', foreignKey: 'project_id' });

// Task - Assignee (Employee)
Task.belongsTo(Employee, { as: 'assignee', foreignKey: 'assignee_id' });
Employee.hasMany(Task, { as: 'assignedTasks', foreignKey: 'assignee_id' });

// Time Entry - Task
Task.hasMany(TimeEntry, { as: 'timeEntries', foreignKey: 'task_id' });
TimeEntry.belongsTo(Task, { as: 'task', foreignKey: 'task_id' });

// Time Entry - Employee
Employee.hasMany(TimeEntry, { as: 'timeEntries', foreignKey: 'employee_id' });
TimeEntry.belongsTo(Employee, { as: 'employee', foreignKey: 'employee_id' });

// Project - Manager (Employee)
Project.belongsTo(Employee, { as: 'manager', foreignKey: 'manager_id' });
Employee.hasMany(Project, { as: 'managedProjects', foreignKey: 'manager_id' });

// Project - Customer
Project.belongsTo(Customer, { as: 'customer', foreignKey: 'customer_id' });
Customer.hasMany(Project, { as: 'projects', foreignKey: 'customer_id' });

// Export all models
module.exports = {
    sequelize,
    User,
    Role,
    Permission,
    AuditLog,
    Customer,
    Vendor,
    Product,
    ProductCategory,
    Warehouse,
    InventoryItem,
    Account,
    JournalEntry,
    Invoice,
    InvoiceLine,
    Payment,
    PurchaseOrder,
    PurchaseOrderLine,
    Lead,
    Opportunity,
    SalesOrder,
    SalesOrderLine,
    Employee,
    Department,
    LeaveRequest,
    Timesheet,
    Project,
    Task,
    TimeEntry,
    Notification,
    Workflow,
    WorkflowInstance,
    DocumentUpload,
    ExpenseClaim
};
