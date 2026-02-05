/**
 * Error Handler Middleware
 */

const logger = require('../config/logger');

/**
 * 404 Not Found Handler
 */
const notFoundHandler = (req, res, next) => {
    res.status(404).render('errors/404', {
        title: 'Page Not Found',
        message: 'The page you are looking for does not exist.',
        layout: 'layouts/error'
    });
};

/**
 * Global Error Handler
 */
const errorHandler = (err, req, res, next) => {
    // Log the error
    logger.error('Application Error:', {
        message: err.message,
        stack: err.stack,
        url: req.originalUrl,
        method: req.method,
        ip: req.ip,
        user: req.user ? req.user.id : 'anonymous'
    });

    // Set status code
    const statusCode = err.status || err.statusCode || 500;

    // Handle different error types
    if (err.name === 'SequelizeValidationError') {
        const messages = err.errors.map(e => e.message);
        
        if (req.xhr || req.headers.accept?.includes('application/json')) {
            return res.status(400).json({
                success: false,
                message: 'Validation Error',
                errors: messages
            });
        }
        
        req.flash('error', messages.join(', '));
        return res.redirect('back');
    }

    if (err.name === 'SequelizeUniqueConstraintError') {
        const field = err.errors[0]?.path || 'field';
        const message = `A record with this ${field} already exists`;
        
        if (req.xhr || req.headers.accept?.includes('application/json')) {
            return res.status(409).json({
                success: false,
                message: message
            });
        }
        
        req.flash('error', message);
        return res.redirect('back');
    }

    if (err.name === 'SequelizeForeignKeyConstraintError') {
        const message = 'Cannot delete or update this record because it is referenced by other records';
        
        if (req.xhr || req.headers.accept?.includes('application/json')) {
            return res.status(409).json({
                success: false,
                message: message
            });
        }
        
        req.flash('error', message);
        return res.redirect('back');
    }

    // CSRF token error
    if (err.code === 'EBADCSRFTOKEN') {
        if (req.xhr || req.headers.accept?.includes('application/json')) {
            return res.status(403).json({
                success: false,
                message: 'Invalid or expired form token. Please refresh the page and try again.'
            });
        }
        
        req.flash('error', 'Invalid or expired form token. Please refresh the page and try again.');
        return res.redirect('back');
    }

    // Multer file upload errors
    if (err.code === 'LIMIT_FILE_SIZE') {
        const message = 'File is too large. Maximum size allowed is 10MB';
        
        if (req.xhr || req.headers.accept?.includes('application/json')) {
            return res.status(400).json({
                success: false,
                message: message
            });
        }
        
        req.flash('error', message);
        return res.redirect('back');
    }

    // API/AJAX response
    if (req.xhr || req.headers.accept?.includes('application/json')) {
        return res.status(statusCode).json({
            success: false,
            message: process.env.NODE_ENV === 'production' 
                ? 'An error occurred. Please try again later.' 
                : err.message,
            ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
        });
    }

    // Render error page
    res.status(statusCode).render('errors/500', {
        title: 'Error',
        message: process.env.NODE_ENV === 'production' 
            ? 'Something went wrong. Please try again later.' 
            : err.message,
        error: process.env.NODE_ENV === 'development' ? err : {},
        layout: 'layouts/error'
    });
};

/**
 * Async handler wrapper to catch errors in async routes
 */
const asyncHandler = (fn) => {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
};

module.exports = {
    notFoundHandler,
    errorHandler,
    asyncHandler
};
