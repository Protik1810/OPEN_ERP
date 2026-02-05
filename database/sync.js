// Database sync script - creates/updates tables based on models

const { sequelize } = require('../models');
const logger = require('../config/logger');

async function sync() {
    try {
        logger.info('Syncing database...');
        
        // Use alter: true to update existing tables
        // Use force: true to drop and recreate (CAUTION: destroys data)
        await sequelize.sync({ alter: true });
        
        logger.info('Database synced successfully');
        process.exit(0);
    } catch (error) {
        logger.error('Database sync error:', error);
        process.exit(1);
    }
}

sync();
