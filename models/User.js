/**
 * User Model
 */

const bcrypt = require('bcryptjs');

module.exports = (sequelize, DataTypes) => {
    const User = sequelize.define('User', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        username: {
            type: DataTypes.STRING(50),
            unique: true,
            allowNull: false,
            validate: {
                len: [3, 50],
                isAlphanumeric: true
            }
        },
        email: {
            type: DataTypes.STRING(100),
            unique: true,
            allowNull: false,
            validate: {
                isEmail: true
            },
            set(value) {
                this.setDataValue('email', value.toLowerCase());
            }
        },
        password: {
            type: DataTypes.STRING,
            allowNull: false
        },
        firstName: {
            type: DataTypes.STRING(50),
            allowNull: false,
            field: 'first_name'
        },
        lastName: {
            type: DataTypes.STRING(50),
            allowNull: false,
            field: 'last_name'
        },
        phone: {
            type: DataTypes.STRING(20),
            allowNull: true
        },
        avatar: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        isActive: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
            field: 'is_active'
        },
        isEmailVerified: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
            field: 'is_email_verified'
        },
        lastLogin: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'last_login'
        },
        passwordResetToken: {
            type: DataTypes.STRING,
            allowNull: true,
            field: 'password_reset_token'
        },
        passwordResetExpires: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'password_reset_expires'
        },
        twoFactorSecret: {
            type: DataTypes.STRING,
            allowNull: true,
            field: 'two_factor_secret'
        },
        twoFactorEnabled: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
            field: 'two_factor_enabled'
        },
        preferences: {
            type: DataTypes.JSONB,
            defaultValue: {},
            allowNull: true
        }
    }, {
        tableName: 'users',
        timestamps: true,
        paranoid: true,
        hooks: {
            beforeCreate: async (user) => {
                if (user.password) {
                    const salt = await bcrypt.genSalt(parseInt(process.env.BCRYPT_ROUNDS) || 10);
                    user.password = await bcrypt.hash(user.password, salt);
                }
            },
            beforeUpdate: async (user) => {
                if (user.changed('password')) {
                    const salt = await bcrypt.genSalt(parseInt(process.env.BCRYPT_ROUNDS) || 10);
                    user.password = await bcrypt.hash(user.password, salt);
                }
            }
        }
    });

    // Instance methods
    User.prototype.validatePassword = async function(password) {
        return await bcrypt.compare(password, this.password);
    };

    User.prototype.getFullName = function() {
        return `${this.firstName} ${this.lastName}`;
    };

    User.prototype.hasPermission = function(permission) {
        if (!this.permissionsList) return false;
        return this.permissionsList.includes(permission);
    };

    User.prototype.hasRole = function(roleName) {
        if (!this.roles) return false;
        return this.roles.some(role => role.name === roleName);
    };

    User.prototype.toJSON = function() {
        const values = { ...this.get() };
        delete values.password;
        delete values.passwordResetToken;
        delete values.passwordResetExpires;
        delete values.twoFactorSecret;
        return values;
    };

    return User;
};
