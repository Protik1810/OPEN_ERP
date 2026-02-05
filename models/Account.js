/**
 * Account Model (Chart of Accounts)
 */

module.exports = (sequelize, DataTypes) => {
    const Account = sequelize.define('Account', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        accountNumber: {
            type: DataTypes.STRING(20),
            unique: true,
            allowNull: false,
            field: 'account_number'
        },
        name: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        accountType: {
            type: DataTypes.ENUM('asset', 'liability', 'equity', 'revenue', 'expense'),
            allowNull: false,
            field: 'account_type'
        },
        parentId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'parent_id'
        },
        normalBalance: {
            type: DataTypes.ENUM('debit', 'credit'),
            allowNull: false,
            field: 'normal_balance'
        },
        currentBalance: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'current_balance'
        },
        isHeader: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
            field: 'is_header',
            comment: 'Is this a header/parent account only'
        },
        isBankAccount: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
            field: 'is_bank_account'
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
        isActive: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
            field: 'is_active'
        },
        isSystem: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
            field: 'is_system',
            comment: 'System accounts cannot be deleted'
        }
    }, {
        tableName: 'accounts',
        timestamps: true,
        paranoid: true
    });

    // Self-reference for hierarchy
    Account.belongsTo(Account, { as: 'parent', foreignKey: 'parent_id' });
    Account.hasMany(Account, { as: 'children', foreignKey: 'parent_id' });

    return Account;
};
