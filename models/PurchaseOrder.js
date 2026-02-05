/**
 * Purchase Order Model
 */

module.exports = (sequelize, DataTypes) => {
    const PurchaseOrder = sequelize.define('PurchaseOrder', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        poNumber: {
            type: DataTypes.STRING(30),
            unique: true,
            allowNull: false,
            field: 'po_number'
        },
        vendorId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'vendor_id'
        },
        orderDate: {
            type: DataTypes.DATEONLY,
            allowNull: false,
            field: 'order_date'
        },
        expectedDate: {
            type: DataTypes.DATEONLY,
            allowNull: true,
            field: 'expected_date'
        },
        warehouseId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'warehouse_id'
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
        receivedAmount: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'received_amount',
            comment: 'Value of goods received'
        },
        // Status
        status: {
            type: DataTypes.ENUM('draft', 'pending_approval', 'approved', 'ordered', 'partially_received', 'received', 'cancelled'),
            defaultValue: 'draft'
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
        // Additional
        notes: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        termsAndConditions: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'terms_and_conditions'
        },
        attachments: {
            type: DataTypes.ARRAY(DataTypes.STRING),
            defaultValue: []
        },
        // Tracking
        approvedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'approved_at'
        },
        approvedById: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'approved_by_id'
        },
        createdById: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'created_by_id'
        }
    }, {
        tableName: 'purchase_orders',
        timestamps: true,
        paranoid: true,
        hooks: {
            beforeCreate: async (po) => {
                if (!po.poNumber) {
                    const date = new Date();
                    const year = date.getFullYear().toString().slice(-2);
                    const month = String(date.getMonth() + 1).padStart(2, '0');
                    const count = await sequelize.models.PurchaseOrder.count();
                    po.poNumber = `PO${year}${month}${String(count + 1).padStart(5, '0')}`;
                }
            }
        }
    });

    return PurchaseOrder;
};
