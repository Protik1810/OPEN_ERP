/**
 * Project Model
 */

module.exports = (sequelize, DataTypes) => {
    const Project = sequelize.define('Project', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        projectNumber: {
            type: DataTypes.STRING(20),
            unique: true,
            allowNull: false,
            field: 'project_number'
        },
        name: {
            type: DataTypes.STRING(200),
            allowNull: false
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        customerId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'customer_id'
        },
        managerId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'manager_id'
        },
        // Dates
        startDate: {
            type: DataTypes.DATEONLY,
            allowNull: true,
            field: 'start_date'
        },
        endDate: {
            type: DataTypes.DATEONLY,
            allowNull: true,
            field: 'end_date'
        },
        actualStartDate: {
            type: DataTypes.DATEONLY,
            allowNull: true,
            field: 'actual_start_date'
        },
        actualEndDate: {
            type: DataTypes.DATEONLY,
            allowNull: true,
            field: 'actual_end_date'
        },
        // Budget
        budgetedHours: {
            type: DataTypes.DECIMAL(10, 2),
            defaultValue: 0,
            field: 'budgeted_hours'
        },
        actualHours: {
            type: DataTypes.DECIMAL(10, 2),
            defaultValue: 0,
            field: 'actual_hours'
        },
        budgetAmount: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'budget_amount'
        },
        actualCost: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'actual_cost'
        },
        // Billing
        billingType: {
            type: DataTypes.ENUM('fixed', 'time_material', 'milestone'),
            defaultValue: 'fixed',
            field: 'billing_type'
        },
        hourlyRate: {
            type: DataTypes.DECIMAL(10, 2),
            defaultValue: 0,
            field: 'hourly_rate'
        },
        totalBilled: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'total_billed'
        },
        // Status
        status: {
            type: DataTypes.ENUM('planning', 'in_progress', 'on_hold', 'completed', 'cancelled'),
            defaultValue: 'planning'
        },
        priority: {
            type: DataTypes.ENUM('low', 'medium', 'high', 'urgent'),
            defaultValue: 'medium'
        },
        progress: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
            comment: 'Completion percentage'
        },
        // Additional
        color: {
            type: DataTypes.STRING(10),
            defaultValue: '#3498db',
            comment: 'Color for UI display'
        },
        tags: {
            type: DataTypes.ARRAY(DataTypes.STRING),
            defaultValue: []
        },
        attachments: {
            type: DataTypes.ARRAY(DataTypes.STRING),
            defaultValue: []
        },
        notes: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        createdById: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'created_by_id'
        }
    }, {
        tableName: 'projects',
        timestamps: true,
        paranoid: true,
        hooks: {
            beforeCreate: async (project) => {
                if (!project.projectNumber) {
                    const count = await sequelize.models.Project.count();
                    project.projectNumber = `PRJ${String(count + 1).padStart(5, '0')}`;
                }
            }
        }
    });

    return Project;
};
