/**
 * Customer Model
 */

module.exports = (sequelize, DataTypes) => {
    const Customer = sequelize.define('Customer', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        customerNumber: {
            type: DataTypes.STRING(20),
            unique: true,
            allowNull: false,
            field: 'customer_number'
        },
        name: {
            type: DataTypes.STRING(200),
            allowNull: false
        },
        email: {
            type: DataTypes.STRING(100),
            allowNull: true,
            validate: {
                isEmail: true
            }
        },
        phone: {
            type: DataTypes.STRING(20),
            allowNull: true
        },
        mobile: {
            type: DataTypes.STRING(20),
            allowNull: true
        },
        website: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        gstNumber: {
            type: DataTypes.STRING(20),
            allowNull: true,
            field: 'gst_number'
        },
        panNumber: {
            type: DataTypes.STRING(15),
            allowNull: true,
            field: 'pan_number'
        },
        // Billing Address
        billingAddress: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'billing_address'
        },
        billingCity: {
            type: DataTypes.STRING(100),
            allowNull: true,
            field: 'billing_city'
        },
        billingState: {
            type: DataTypes.STRING(100),
            allowNull: true,
            field: 'billing_state'
        },
        billingPostalCode: {
            type: DataTypes.STRING(10),
            allowNull: true,
            field: 'billing_postal_code'
        },
        billingCountry: {
            type: DataTypes.STRING(100),
            defaultValue: 'India',
            field: 'billing_country'
        },
        // Shipping Address
        shippingAddress: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'shipping_address'
        },
        shippingCity: {
            type: DataTypes.STRING(100),
            allowNull: true,
            field: 'shipping_city'
        },
        shippingState: {
            type: DataTypes.STRING(100),
            allowNull: true,
            field: 'shipping_state'
        },
        shippingPostalCode: {
            type: DataTypes.STRING(10),
            allowNull: true,
            field: 'shipping_postal_code'
        },
        shippingCountry: {
            type: DataTypes.STRING(100),
            defaultValue: 'India',
            field: 'shipping_country'
        },
        // Credit terms
        creditLimit: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'credit_limit'
        },
        paymentTerms: {
            type: DataTypes.INTEGER,
            defaultValue: 30,
            field: 'payment_terms',
            comment: 'Payment terms in days'
        },
        // Status
        isActive: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
            field: 'is_active'
        },
        notes: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        tags: {
            type: DataTypes.ARRAY(DataTypes.STRING),
            defaultValue: []
        }
    }, {
        tableName: 'customers',
        timestamps: true,
        paranoid: true,
        hooks: {
            beforeCreate: async (customer) => {
                if (!customer.customerNumber) {
                    const count = await sequelize.models.Customer.count();
                    customer.customerNumber = `CUST${String(count + 1).padStart(6, '0')}`;
                }
            }
        }
    });

    return Customer;
};
