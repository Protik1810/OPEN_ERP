/**
 * WorkflowInstance Model - Tracks workflow executions
 */

module.exports = (sequelize, DataTypes) => {
    const WorkflowInstance = sequelize.define('WorkflowInstance', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        workflowId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'workflow_id'
        },
        entityType: {
            type: DataTypes.STRING(50),
            allowNull: false,
            field: 'entity_type'
        },
        entityId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'entity_id'
        },
        currentStep: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
            field: 'current_step'
        },
        status: {
            type: DataTypes.ENUM('pending', 'in_progress', 'approved', 'rejected', 'cancelled'),
            defaultValue: 'pending'
        },
        approvalHistory: {
            type: DataTypes.JSONB,
            defaultValue: [],
            field: 'approval_history',
            comment: 'Array of {stepIndex, userId, action, timestamp, comments}'
        },
        initiatedById: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'initiated_by_id'
        },
        completedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'completed_at'
        }
    }, {
        tableName: 'workflow_instances',
        timestamps: true
    });

    return WorkflowInstance;
};
