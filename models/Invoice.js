/**
 * Invoice Model
 */

module.exports = (sequelize, DataTypes) => {
    const Invoice = sequelize.define('Invoice', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        invoiceNumber: {
            type: DataTypes.STRING(30),
            unique: true,
            allowNull: false,
            field: 'invoice_number'
        },
        customerId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'customer_id'
        },
        invoiceDate: {
            type: DataTypes.DATEONLY,
            allowNull: false,
            field: 'invoice_date'
        },
        dueDate: {
            type: DataTypes.DATEONLY,
            allowNull: false,
            field: 'due_date'
        },
        // Amounts
        subtotal: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0
        },
        discountType: {
            type: DataTypes.ENUM('percentage', 'fixed'),
            defaultValue: 'percentage',
            field: 'discount_type'
        },
        discountValue: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'discount_value'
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
        totalTax: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'total_tax'
        },
        totalAmount: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'total_amount'
        },
        paidAmount: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'paid_amount'
        },
        balanceAmount: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'balance_amount'
        },
        // Status
        status: {
            type: DataTypes.ENUM('draft', 'pending', 'sent', 'partially_paid', 'paid', 'overdue', 'cancelled'),
            defaultValue: 'draft'
        },
        // Shipping
        shippingAddress: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'shipping_address'
        },
        shippingCharges: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'shipping_charges'
        },
        // Additional
        poNumber: {
            type: DataTypes.STRING(50),
            allowNull: true,
            field: 'po_number',
            comment: 'Customer PO reference'
        },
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
        sentAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'sent_at'
        },
        paidAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'paid_at'
        },
        createdById: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'created_by_id'
        }
    }, {
        tableName: 'invoices',
        timestamps: true,
        paranoid: true,
        hooks: {
            beforeCreate: async (invoice) => {
                if (!invoice.invoiceNumber) {
                    const date = new Date();
                    const year = date.getFullYear().toString().slice(-2);
                    const month = String(date.getMonth() + 1).padStart(2, '0');
                    const count = await sequelize.models.Invoice.count({
                        where: sequelize.where(
                            sequelize.fn('date_part', 'year', sequelize.col('created_at')),
                            date.getFullYear()
                        )
                    });
                    invoice.invoiceNumber = `INV${year}${month}${String(count + 1).padStart(5, '0')}`;
                }
            }
        }
    });

    return Invoice;
};
