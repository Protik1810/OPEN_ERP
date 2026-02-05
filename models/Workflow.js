/**
 * Workflow Model - Manages approval workflows
 */

module.exports = (sequelize, DataTypes) => {
    const Workflow = sequelize.define('Workflow', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        name: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        entityType: {
            type: DataTypes.ENUM('purchase_order', 'leave_request', 'expense', 'invoice', 'time_entry'),
            allowNull: false,
            field: 'entity_type'
        },
        triggerCondition: {
            type: DataTypes.JSONB,
            defaultValue: {},
            field: 'trigger_condition',
            comment: 'JSON conditions like {amount: {gt: 10000}}'
        },
        steps: {
            type: DataTypes.JSONB,
            defaultValue: [],
            comment: 'Array of approval steps [{roleId, userId, order}]'
        },
        isActive: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
            field: 'is_active'
        },
        createdById: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'created_by_id'
        }
    }, {
        tableName: 'workflows',
        timestamps: true
    });

    return Workflow;
};
