/**
 * Index Routes - Home and Dashboard redirects
 */

const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/auth');

// Home page - redirect to dashboard or login
router.get('/', (req, res) => {
    if (req.isAuthenticated()) {
        return res.redirect('/dashboard');
    }
    res.redirect('/auth/login');
});

// Health check endpoint
router.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

module.exports = router;
