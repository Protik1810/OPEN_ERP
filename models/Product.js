/**
 * Product Model
 */

module.exports = (sequelize, DataTypes) => {
    const Product = sequelize.define('Product', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        sku: {
            type: DataTypes.STRING(50),
            unique: true,
            allowNull: false,
            comment: 'Stock Keeping Unit'
        },
        name: {
            type: DataTypes.STRING(200),
            allowNull: false
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        categoryId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'category_id'
        },
        // Pricing
        costPrice: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'cost_price'
        },
        sellingPrice: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'selling_price'
        },
        mrp: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            comment: 'Maximum Retail Price'
        },
        // Tax
        gstRate: {
            type: DataTypes.DECIMAL(5, 2),
            defaultValue: 18,
            field: 'gst_rate'
        },
        hsnCode: {
            type: DataTypes.STRING(20),
            allowNull: true,
            field: 'hsn_code',
            comment: 'HSN/SAC Code for GST'
        },
        // Units
        unit: {
            type: DataTypes.STRING(20),
            defaultValue: 'PCS',
            comment: 'Unit of measurement'
        },
        // Inventory
        reorderLevel: {
            type: DataTypes.INTEGER,
            defaultValue: 10,
            field: 'reorder_level'
        },
        reorderQuantity: {
            type: DataTypes.INTEGER,
            defaultValue: 50,
            field: 'reorder_quantity'
        },
        // Physical
        weight: {
            type: DataTypes.DECIMAL(10, 3),
            allowNull: true,
            comment: 'Weight in KG'
        },
        dimensions: {
            type: DataTypes.JSONB,
            allowNull: true,
            comment: 'Length, Width, Height'
        },
        // Media
        images: {
            type: DataTypes.ARRAY(DataTypes.STRING),
            defaultValue: []
        },
        // Tracking
        trackInventory: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
            field: 'track_inventory'
        },
        allowNegativeStock: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
            field: 'allow_negative_stock'
        },
        // Type
        productType: {
            type: DataTypes.ENUM('physical', 'service', 'digital'),
            defaultValue: 'physical',
            field: 'product_type'
        },
        // Status
        isActive: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
            field: 'is_active'
        },
        isFeatured: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
            field: 'is_featured'
        },
        tags: {
            type: DataTypes.ARRAY(DataTypes.STRING),
            defaultValue: []
        },
        notes: {
            type: DataTypes.TEXT,
            allowNull: true
        }
    }, {
        tableName: 'products',
        timestamps: true,
        paranoid: true
    });

    return Product;
};
