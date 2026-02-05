/**
 * Quotation Model
 * For generating sales quotations
 */

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Quotation = sequelize.define('Quotation', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    quotationNumber: {
        type: DataTypes.STRING(50),
        unique: true,
        allowNull: false
    },
    customerId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'Customers', key: 'id' }
    },
    quotationDate: {
        type: DataTypes.DATEONLY,
        defaultValue: DataTypes.NOW
    },
    validUntil: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    status: {
        type: DataTypes.ENUM('draft', 'sent', 'accepted', 'rejected', 'expired', 'converted'),
        defaultValue: 'draft'
    },
    subtotal: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0
    },
    discountPercent: {
        type: DataTypes.DECIMAL(5, 2),
        defaultValue: 0
    },
    discountAmount: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0
    },
    taxAmount: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0
    },
    totalAmount: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0
    },
    notes: {
        type: DataTypes.TEXT
    },
    terms: {
        type: DataTypes.TEXT
    },
    convertedToOrderId: {
        type: DataTypes.UUID,
        references: { model: 'SalesOrders', key: 'id' }
    },
    createdById: {
        type: DataTypes.UUID,
        references: { model: 'Users', key: 'id' }
    }
}, {
    tableName: 'Quotations',
    timestamps: true,
    hooks: {
        beforeCreate: async (quotation) => {
            if (!quotation.quotationNumber) {
                const date = new Date();
                const prefix = `QT${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}`;
                const count = await Quotation.count({
                    where: sequelize.where(
                        sequelize.fn('LEFT', sequelize.col('quotationNumber'), prefix.length),
                        prefix
                    )
                });
                quotation.quotationNumber = `${prefix}${String(count + 1).padStart(4, '0')}`;
            }
        }
    }
});

const QuotationLine = sequelize.define('QuotationLine', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    quotationId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'Quotations', key: 'id' }
    },
    productId: {
        type: DataTypes.UUID,
        references: { model: 'Products', key: 'id' }
    },
    description: {
        type: DataTypes.STRING(500),
        allowNull: false
    },
    quantity: {
        type: DataTypes.DECIMAL(10, 2),
        defaultValue: 1
    },
    unit: {
        type: DataTypes.STRING(20),
        defaultValue: 'PCS'
    },
    unitPrice: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false
    },
    discountPercent: {
        type: DataTypes.DECIMAL(5, 2),
        defaultValue: 0
    },
    taxRate: {
        type: DataTypes.DECIMAL(5, 2),
        defaultValue: 18
    },
    lineTotal: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0
    },
    sortOrder: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    }
}, {
    tableName: 'QuotationLines',
    timestamps: true
});

// Associations
Quotation.hasMany(QuotationLine, { foreignKey: 'quotationId', as: 'lines' });
QuotationLine.belongsTo(Quotation, { foreignKey: 'quotationId' });

module.exports = { Quotation, QuotationLine };
