/**
 * Invoice Line Model
 */

module.exports = (sequelize, DataTypes) => {
    const InvoiceLine = sequelize.define('InvoiceLine', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        invoiceId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'invoice_id'
        },
        productId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'product_id'
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: false
        },
        quantity: {
            type: DataTypes.DECIMAL(15, 3),
            allowNull: false,
            defaultValue: 1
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
        discountAmount: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'discount_amount'
        },
        taxableAmount: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'taxable_amount'
        },
        gstRate: {
            type: DataTypes.DECIMAL(5, 2),
            defaultValue: 18,
            field: 'gst_rate'
        },
        cgstAmount: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'cgst_amount'
        },
        sgstAmount: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'sgst_amount'
        },
        igstAmount: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'igst_amount'
        },
        totalAmount: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'total_amount'
        },
        hsnCode: {
            type: DataTypes.STRING(20),
            allowNull: true,
            field: 'hsn_code'
        },
        sortOrder: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
            field: 'sort_order'
        }
    }, {
        tableName: 'invoice_lines',
        timestamps: true
    });

    return InvoiceLine;
};
