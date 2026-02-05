/**
 * Redis Configuration for Sessions and Caching
 */

const Redis = require('ioredis');
const logger = require('./logger');

const redisClient = new Redis({
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT) || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    maxRetriesPerRequest: 3,
    retryDelayOnFailover: 100,
    enableReadyCheck: true,
    lazyConnect: true
});

redisClient.on('connect', () => {
    logger.info('✅ Redis client connected');
});

redisClient.on('ready', () => {
    logger.info('✅ Redis client ready');
});

redisClient.on('error', (err) => {
    logger.error('❌ Redis client error:', err);
});

redisClient.on('close', () => {
    logger.warn('⚠️ Redis client connection closed');
});

// Connect to Redis
redisClient.connect().catch((err) => {
    logger.error('Failed to connect to Redis:', err);
});

module.exports = redisClient;
