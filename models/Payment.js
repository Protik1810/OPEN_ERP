/**
 * Payment Model
 */

module.exports = (sequelize, DataTypes) => {
    const Payment = sequelize.define('Payment', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        paymentNumber: {
            type: DataTypes.STRING(30),
            unique: true,
            allowNull: false,
            field: 'payment_number'
        },
        paymentDate: {
            type: DataTypes.DATEONLY,
            allowNull: false,
            field: 'payment_date'
        },
        paymentType: {
            type: DataTypes.ENUM('received', 'made'),
            allowNull: false,
            field: 'payment_type',
            comment: 'received = from customer, made = to vendor'
        },
        customerId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'customer_id'
        },
        vendorId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'vendor_id'
        },
        invoiceId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'invoice_id'
        },
        billId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'bill_id'
        },
        amount: {
            type: DataTypes.DECIMAL(15, 2),
            allowNull: false
        },
        paymentMethod: {
            type: DataTypes.ENUM('cash', 'check', 'bank_transfer', 'credit_card', 'upi', 'other'),
            defaultValue: 'bank_transfer',
            field: 'payment_method'
        },
        bankAccountId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'bank_account_id'
        },
        referenceNumber: {
            type: DataTypes.STRING(100),
            allowNull: true,
            field: 'reference_number',
            comment: 'Check number, transaction ID, etc.'
        },
        notes: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        status: {
            type: DataTypes.ENUM('pending', 'completed', 'failed', 'cancelled'),
            defaultValue: 'completed'
        },
        createdById: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'created_by_id'
        }
    }, {
        tableName: 'payments',
        timestamps: true,
        paranoid: true,
        hooks: {
            beforeCreate: async (payment) => {
                if (!payment.paymentNumber) {
                    const prefix = payment.paymentType === 'received' ? 'RCP' : 'PAY';
                    const count = await sequelize.models.Payment.count();
                    payment.paymentNumber = `${prefix}${String(count + 1).padStart(8, '0')}`;
                }
            }
        }
    });

    return Payment;
};
