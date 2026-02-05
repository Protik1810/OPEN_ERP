/**
 * Vendor Model
 */

module.exports = (sequelize, DataTypes) => {
    const Vendor = sequelize.define('Vendor', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        vendorNumber: {
            type: DataTypes.STRING(20),
            unique: true,
            allowNull: false,
            field: 'vendor_number'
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
        bankName: {
            type: DataTypes.STRING(100),
            allowNull: true,
            field: 'bank_name'
        },
        bankAccountNumber: {
            type: DataTypes.STRING(30),
            allowNull: true,
            field: 'bank_account_number'
        },
        bankIfscCode: {
            type: DataTypes.STRING(15),
            allowNull: true,
            field: 'bank_ifsc_code'
        },
        // Address
        address: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        city: {
            type: DataTypes.STRING(100),
            allowNull: true
        },
        state: {
            type: DataTypes.STRING(100),
            allowNull: true
        },
        postalCode: {
            type: DataTypes.STRING(10),
            allowNull: true,
            field: 'postal_code'
        },
        country: {
            type: DataTypes.STRING(100),
            defaultValue: 'India'
        },
        // Payment terms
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
        tableName: 'vendors',
        timestamps: true,
        paranoid: true,
        hooks: {
            beforeCreate: async (vendor) => {
                if (!vendor.vendorNumber) {
                    const count = await sequelize.models.Vendor.count();
                    vendor.vendorNumber = `VEND${String(count + 1).padStart(6, '0')}`;
                }
            }
        }
    });

    return Vendor;
};
