/**
 * Task Model
 */

module.exports = (sequelize, DataTypes) => {
    const Task = sequelize.define('Task', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        taskNumber: {
            type: DataTypes.STRING(20),
            unique: true,
            allowNull: false,
            field: 'task_number'
        },
        projectId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'project_id'
        },
        parentTaskId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'parent_task_id'
        },
        name: {
            type: DataTypes.STRING(200),
            allowNull: false
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        assigneeId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'assignee_id'
        },
        // Dates
        startDate: {
            type: DataTypes.DATEONLY,
            allowNull: true,
            field: 'start_date'
        },
        dueDate: {
            type: DataTypes.DATEONLY,
            allowNull: true,
            field: 'due_date'
        },
        completedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'completed_at'
        },
        // Effort
        estimatedHours: {
            type: DataTypes.DECIMAL(8, 2),
            defaultValue: 0,
            field: 'estimated_hours'
        },
        actualHours: {
            type: DataTypes.DECIMAL(8, 2),
            defaultValue: 0,
            field: 'actual_hours'
        },
        // Status
        status: {
            type: DataTypes.ENUM('todo', 'in_progress', 'review', 'done', 'blocked'),
            defaultValue: 'todo'
        },
        priority: {
            type: DataTypes.ENUM('low', 'medium', 'high', 'urgent'),
            defaultValue: 'medium'
        },
        progress: {
            type: DataTypes.INTEGER,
            defaultValue: 0
        },
        // Billing
        isBillable: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
            field: 'is_billable'
        },
        // Display
        sortOrder: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
            field: 'sort_order'
        },
        color: {
            type: DataTypes.STRING(10),
            allowNull: true
        },
        tags: {
            type: DataTypes.ARRAY(DataTypes.STRING),
            defaultValue: []
        },
        attachments: {
            type: DataTypes.ARRAY(DataTypes.STRING),
            defaultValue: []
        },
        createdById: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'created_by_id'
        }
    }, {
        tableName: 'tasks',
        timestamps: true,
        paranoid: true,
        hooks: {
            beforeCreate: async (task) => {
                if (!task.taskNumber) {
                    const count = await sequelize.models.Task.count();
                    task.taskNumber = `TSK${String(count + 1).padStart(6, '0')}`;
                }
            }
        }
    });

    // Self-reference for subtasks
    Task.belongsTo(Task, { as: 'parentTask', foreignKey: 'parent_task_id' });
    Task.hasMany(Task, { as: 'subtasks', foreignKey: 'parent_task_id' });

    return Task;
};
