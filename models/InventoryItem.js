/**
 * Inventory Item Model
 * Tracks stock levels per product per warehouse
 */

module.exports = (sequelize, DataTypes) => {
    const InventoryItem = sequelize.define('InventoryItem', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        productId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'product_id'
        },
        warehouseId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'warehouse_id'
        },
        quantity: {
            type: DataTypes.DECIMAL(15, 3),
            defaultValue: 0
        },
        reservedQuantity: {
            type: DataTypes.DECIMAL(15, 3),
            defaultValue: 0,
            field: 'reserved_quantity',
            comment: 'Quantity reserved for pending orders'
        },
        binLocation: {
            type: DataTypes.STRING(50),
            allowNull: true,
            field: 'bin_location',
            comment: 'Physical location in warehouse'
        },
        lotNumber: {
            type: DataTypes.STRING(50),
            allowNull: true,
            field: 'lot_number'
        },
        serialNumber: {
            type: DataTypes.STRING(100),
            allowNull: true,
            field: 'serial_number'
        },
        expiryDate: {
            type: DataTypes.DATEONLY,
            allowNull: true,
            field: 'expiry_date'
        },
        lastCountDate: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'last_count_date'
        },
        costValue: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'cost_value',
            comment: 'Total cost value of inventory'
        }
    }, {
        tableName: 'inventory_items',
        timestamps: true,
        indexes: [
            {
                unique: true,
                fields: ['product_id', 'warehouse_id', 'lot_number'],
                where: {
                    lot_number: { [sequelize.Sequelize.Op.ne]: null }
                }
            }
        ]
    });

    // Virtual for available quantity
    InventoryItem.prototype.getAvailableQuantity = function() {
        return parseFloat(this.quantity) - parseFloat(this.reservedQuantity);
    };

    return InventoryItem;
};
