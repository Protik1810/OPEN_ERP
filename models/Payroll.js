/**
 * Payroll Model
 * For employee payroll processing
 */

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Payroll = sequelize.define('Payroll', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    employeeId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'Employees', key: 'id' }
    },
    payPeriodStart: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    payPeriodEnd: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    payDate: {
        type: DataTypes.DATEONLY
    },
    status: {
        type: DataTypes.ENUM('draft', 'calculated', 'approved', 'paid', 'cancelled'),
        defaultValue: 'draft'
    },
    // Earnings
    basicSalary: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0
    },
    houseRentAllowance: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0
    },
    conveyanceAllowance: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0
    },
    medicalAllowance: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0
    },
    specialAllowance: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0
    },
    overtime: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0
    },
    bonus: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0
    },
    grossEarnings: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0
    },
    // Deductions
    providentFund: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0
    },
    professionalTax: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0
    },
    incomeTax: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0
    },
    esi: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0
    },
    loanDeduction: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0
    },
    otherDeductions: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0
    },
    totalDeductions: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0
    },
    // Net Pay
    netPay: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0
    },
    // Days
    workingDays: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    presentDays: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    leaveDays: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    lopDays: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    // Meta
    remarks: {
        type: DataTypes.TEXT
    },
    processedById: {
        type: DataTypes.UUID,
        references: { model: 'Users', key: 'id' }
    },
    approvedById: {
        type: DataTypes.UUID,
        references: { model: 'Users', key: 'id' }
    },
    approvedAt: {
        type: DataTypes.DATE
    }
}, {
    tableName: 'Payrolls',
    timestamps: true,
    hooks: {
        beforeSave: (payroll) => {
            // Calculate gross earnings
            payroll.grossEarnings = parseFloat(payroll.basicSalary || 0) +
                parseFloat(payroll.houseRentAllowance || 0) +
                parseFloat(payroll.conveyanceAllowance || 0) +
                parseFloat(payroll.medicalAllowance || 0) +
                parseFloat(payroll.specialAllowance || 0) +
                parseFloat(payroll.overtime || 0) +
                parseFloat(payroll.bonus || 0);

            // Calculate total deductions
            payroll.totalDeductions = parseFloat(payroll.providentFund || 0) +
                parseFloat(payroll.professionalTax || 0) +
                parseFloat(payroll.incomeTax || 0) +
                parseFloat(payroll.esi || 0) +
                parseFloat(payroll.loanDeduction || 0) +
                parseFloat(payroll.otherDeductions || 0);

            // Calculate net pay
            payroll.netPay = payroll.grossEarnings - payroll.totalDeductions;
        }
    }
});

module.exports = Payroll;
