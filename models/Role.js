/**
 * Role Model
 */

module.exports = (sequelize, DataTypes) => {
    const Role = sequelize.define('Role', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        name: {
            type: DataTypes.STRING(50),
            unique: true,
            allowNull: false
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
        isSystem: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
            field: 'is_system'
        },
        isActive: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
            field: 'is_active'
        },
        level: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
            comment: 'Hierarchy level, higher = more privileges'
        }
    }, {
        tableName: 'roles',
        timestamps: true,
        paranoid: true
    });

    return Role;
};
