/**
 * Database Configuration - Sequelize with PostgreSQL
 */

const { Sequelize } = require('sequelize');
const logger = require('./logger');

const sequelize = new Sequelize(
    process.env.DB_NAME || 'wtl_erp_db',
    process.env.DB_USER || 'wtl_erp_user',
    process.env.DB_PASSWORD || 'wtl_erp_password_2024',
    {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT) || 5432,
        dialect: process.env.DB_DIALECT || 'postgres',
        logging: (msg) => logger.debug(msg),
        pool: {
            max: 50,
            min: 5,
            acquire: 30000,
            idle: 10000
        },
        define: {
            timestamps: true,
            underscored: true,
            freezeTableName: false,
            paranoid: true // Soft deletes
        },
        timezone: '+05:30' // IST timezone
    }
);

// Test database connection
async function testConnection() {
    try {
        await sequelize.authenticate();
        logger.info('✅ PostgreSQL database connection established successfully');
        return true;
    } catch (error) {
        logger.error('❌ Unable to connect to PostgreSQL database:', error);
        throw error;
    }
}

module.exports = { sequelize, testConnection };
