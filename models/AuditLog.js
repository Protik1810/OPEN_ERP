/**
 * Audit Log Model
 * Tracks all important actions in the system
 */

module.exports = (sequelize, DataTypes) => {
    const AuditLog = sequelize.define('AuditLog', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        userId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'user_id'
        },
        action: {
            type: DataTypes.STRING(50),
            allowNull: false,
            comment: 'Action type: CREATE, UPDATE, DELETE, LOGIN, etc.'
        },
        module: {
            type: DataTypes.STRING(50),
            allowNull: false,
            comment: 'Module where action occurred'
        },
        entityType: {
            type: DataTypes.STRING(50),
            allowNull: true,
            field: 'entity_type',
            comment: 'Type of entity affected (e.g., Invoice, Customer)'
        },
        entityId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'entity_id',
            comment: 'ID of the affected entity'
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        oldValues: {
            type: DataTypes.JSONB,
            allowNull: true,
            field: 'old_values'
        },
        newValues: {
            type: DataTypes.JSONB,
            allowNull: true,
            field: 'new_values'
        },
        ipAddress: {
            type: DataTypes.STRING(45),
            allowNull: true,
            field: 'ip_address'
        },
        userAgent: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'user_agent'
        },
        metadata: {
            type: DataTypes.JSONB,
            allowNull: true
        }
    }, {
        tableName: 'audit_logs',
        timestamps: true,
        updatedAt: false // Audit logs should not be updated
    });

    return AuditLog;
};
