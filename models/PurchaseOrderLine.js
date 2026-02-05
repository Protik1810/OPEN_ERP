/**
 * Purchase Order Line Model
 */

module.exports = (sequelize, DataTypes) => {
    const PurchaseOrderLine = sequelize.define('PurchaseOrderLine', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        purchaseOrderId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'purchase_order_id'
        },
        productId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'product_id'
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        quantity: {
            type: DataTypes.DECIMAL(15, 3),
            allowNull: false,
            defaultValue: 1
        },
        receivedQuantity: {
            type: DataTypes.DECIMAL(15, 3),
            defaultValue: 0,
            field: 'received_quantity'
        },
        unit: {
            type: DataTypes.STRING(20),
            defaultValue: 'PCS'
        },
        unitPrice: {
            type: DataTypes.DECIMAL(15, 2),
            allowNull: false,
            field: 'unit_price'
        },
        taxRate: {
            type: DataTypes.DECIMAL(5, 2),
            defaultValue: 18,
            field: 'tax_rate'
        },
        taxAmount: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'tax_amount'
        },
        totalAmount: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'total_amount'
        },
        sortOrder: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
            field: 'sort_order'
        }
    }, {
        tableName: 'purchase_order_lines',
        timestamps: true
    });

    return PurchaseOrderLine;
};
