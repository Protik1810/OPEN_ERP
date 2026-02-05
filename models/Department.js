/**
 * Department Model
 */

module.exports = (sequelize, DataTypes) => {
    const Department = sequelize.define('Department', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        code: {
            type: DataTypes.STRING(20),
            unique: true,
            allowNull: false
        },
        name: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        parentId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'parent_id'
        },
        headId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'head_id',
            comment: 'Department head employee ID'
        },
        costCenter: {
            type: DataTypes.STRING(20),
            allowNull: true,
            field: 'cost_center'
        },
        isActive: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
            field: 'is_active'
        }
    }, {
        tableName: 'departments',
        timestamps: true,
        paranoid: true
    });

    // Self-reference for hierarchy
    Department.belongsTo(Department, { as: 'parent', foreignKey: 'parent_id' });
    Department.hasMany(Department, { as: 'children', foreignKey: 'parent_id' });

    return Department;
};
