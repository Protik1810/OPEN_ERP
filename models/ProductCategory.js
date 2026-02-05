/**
 * Product Category Model
 */

module.exports = (sequelize, DataTypes) => {
    const ProductCategory = sequelize.define('ProductCategory', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        name: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        slug: {
            type: DataTypes.STRING(100),
            unique: true,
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
        image: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        sortOrder: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
            field: 'sort_order'
        },
        isActive: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
            field: 'is_active'
        }
    }, {
        tableName: 'product_categories',
        timestamps: true,
        paranoid: true
    });

    // Self-reference for hierarchy
    ProductCategory.belongsTo(ProductCategory, { as: 'parent', foreignKey: 'parent_id' });
    ProductCategory.hasMany(ProductCategory, { as: 'children', foreignKey: 'parent_id' });

    return ProductCategory;
};
