/**
 * Expense Claim Model
 * Tracks employee expense submissions and approvals
 */

module.exports = (sequelize, DataTypes) => {
    const ExpenseClaim = sequelize.define('ExpenseClaim', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        employeeId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'employee_id'
        },
        date: {
            type: DataTypes.DATEONLY,
            allowNull: false,
            defaultValue: DataTypes.NOW
        },
        amount: {
            type: DataTypes.DECIMAL(15, 2),
            allowNull: false
        },
        currency: {
            type: DataTypes.STRING(3),
            defaultValue: 'INR'
        },
        category: {
            type: DataTypes.ENUM('Travel', 'Meals', 'Accommodation', 'Supplies', 'Other'),
            defaultValue: 'Other'
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        receiptPath: {
            type: DataTypes.STRING,
            allowNull: true,
            field: 'receipt_path'
        },
        status: {
            type: DataTypes.ENUM('pending', 'approved', 'rejected', 'paid'),
            defaultValue: 'pending'
        },
        approvedBy: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'approved_by'
        },
        approvedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'approved_at'
        },
        rejectionReason: {
            type: DataTypes.STRING,
            allowNull: true,
            field: 'rejection_reason'
        }
    }, {
        tableName: 'expense_claims',
        timestamps: true,
        paranoid: true
    });

    return ExpenseClaim;
};
