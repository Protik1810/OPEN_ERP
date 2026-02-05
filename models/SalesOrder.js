/**
 * Sales Order Model
 */

module.exports = (sequelize, DataTypes) => {
    const SalesOrder = sequelize.define('SalesOrder', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        orderNumber: {
            type: DataTypes.STRING(30),
            unique: true,
            allowNull: false,
            field: 'order_number'
        },
        customerId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'customer_id'
        },
        quoteId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'quote_id'
        },
        orderDate: {
            type: DataTypes.DATEONLY,
            allowNull: false,
            field: 'order_date'
        },
        expectedDeliveryDate: {
            type: DataTypes.DATEONLY,
            allowNull: true,
            field: 'expected_delivery_date'
        },
        // Amounts
        subtotal: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0
        },
        discountAmount: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'discount_amount'
        },
        taxAmount: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'tax_amount'
        },
        shippingCharges: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'shipping_charges'
        },
        totalAmount: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'total_amount'
        },
        // Status
        status: {
            type: DataTypes.ENUM('draft', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'),
            defaultValue: 'draft'
        },
        paymentStatus: {
            type: DataTypes.ENUM('pending', 'partial', 'paid'),
            defaultValue: 'pending',
            field: 'payment_status'
        },
        // Addresses
        shippingAddress: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'shipping_address'
        },
        billingAddress: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'billing_address'
        },
        // Shipping
        shippingMethod: {
            type: DataTypes.STRING(50),
            allowNull: true,
            field: 'shipping_method'
        },
        trackingNumber: {
            type: DataTypes.STRING(100),
            allowNull: true,
            field: 'tracking_number'
        },
        // Additional
        customerPoNumber: {
            type: DataTypes.STRING(50),
            allowNull: true,
            field: 'customer_po_number'
        },
        notes: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        internalNotes: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'internal_notes'
        },
        // Assignment
        salesRepId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'sales_rep_id'
        },
        // Dates
        confirmedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'confirmed_at'
        },
        shippedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'shipped_at'
        },
        deliveredAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'delivered_at'
        },
        createdById: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'created_by_id'
        }
    }, {
        tableName: 'sales_orders',
        timestamps: true,
        paranoid: true,
        hooks: {
            beforeCreate: async (order) => {
                if (!order.orderNumber) {
                    const date = new Date();
                    const year = date.getFullYear().toString().slice(-2);
                    const month = String(date.getMonth() + 1).padStart(2, '0');
                    const count = await sequelize.models.SalesOrder.count();
                    order.orderNumber = `SO${year}${month}${String(count + 1).padStart(5, '0')}`;
                }
            }
        }
    });

    return SalesOrder;
};
