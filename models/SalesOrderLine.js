/**
 * Sales Order Line Model
 */

module.exports = (sequelize, DataTypes) => {
    const SalesOrderLine = sequelize.define('SalesOrderLine', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        salesOrderId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'sales_order_id'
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
        shippedQuantity: {
            type: DataTypes.DECIMAL(15, 3),
            defaultValue: 0,
            field: 'shipped_quantity'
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
        discountPercent: {
            type: DataTypes.DECIMAL(5, 2),
            defaultValue: 0,
            field: 'discount_percent'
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
        warehouseId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'warehouse_id'
        },
        sortOrder: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
            field: 'sort_order'
        }
    }, {
        tableName: 'sales_order_lines',
        timestamps: true
    });

    return SalesOrderLine;
};
