/**
 * Time Entry Model
 */

module.exports = (sequelize, DataTypes) => {
    const TimeEntry = sequelize.define('TimeEntry', {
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
        projectId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'project_id'
        },
        taskId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'task_id'
        },
        date: {
            type: DataTypes.DATEONLY,
            allowNull: false
        },
        hours: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: false
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        isBillable: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
            field: 'is_billable'
        },
        isBilled: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
            field: 'is_billed'
        },
        billedInvoiceId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'billed_invoice_id'
        },
        hourlyRate: {
            type: DataTypes.DECIMAL(10, 2),
            defaultValue: 0,
            field: 'hourly_rate'
        },
        totalAmount: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'total_amount'
        },
        status: {
            type: DataTypes.ENUM('draft', 'submitted', 'approved', 'rejected'),
            defaultValue: 'draft'
        },
        approvedById: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'approved_by_id'
        },
        approvedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'approved_at'
        }
    }, {
        tableName: 'time_entries',
        timestamps: true,
        hooks: {
            beforeSave: (entry) => {
                if (entry.hours && entry.hourlyRate) {
                    entry.totalAmount = parseFloat(entry.hours) * parseFloat(entry.hourlyRate);
                }
            }
        }
    });

    return TimeEntry;
};
