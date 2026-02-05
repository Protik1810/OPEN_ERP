/**
 * Permission Model
 */

module.exports = (sequelize, DataTypes) => {
    const Permission = sequelize.define('Permission', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        name: {
            type: DataTypes.STRING(100),
            unique: true,
            allowNull: false,
            comment: 'Permission key (e.g., finance.view, inventory.create)'
        },
        displayName: {
            type: DataTypes.STRING(100),
            allowNull: false,
            field: 'display_name'
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        module: {
            type: DataTypes.STRING(50),
            allowNull: false,
            comment: 'Module this permission belongs to'
        },
        isActive: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
            field: 'is_active'
        }
    }, {
        tableName: 'permissions',
        timestamps: true
    });

    return Permission;
};
