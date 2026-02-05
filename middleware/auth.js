/**
 * Authentication Middleware
 */

const logger = require('../config/logger');

/**
 * Check if user is authenticated
 */
const isAuthenticated = (req, res, next) => {
    if (req.isAuthenticated()) {
        return next();
    }
    
    // Store the original URL for redirect after login
    req.session.returnTo = req.originalUrl;
    
    if (req.xhr || req.headers.accept.includes('application/json')) {
        return res.status(401).json({ 
            success: false, 
            message: 'Authentication required' 
        });
    }
    
    req.flash('error', 'Please log in to continue');
    res.redirect('/auth/login');
};

/**
 * Check if user is NOT authenticated (for login/register pages)
 */
const isNotAuthenticated = (req, res, next) => {
    if (!req.isAuthenticated()) {
        return next();
    }
    res.redirect('/dashboard');
};

/**
 * Check if user has specific permission
 */
const hasPermission = (permission) => {
    return (req, res, next) => {
        if (!req.isAuthenticated()) {
            req.flash('error', 'Please log in to continue');
            return res.redirect('/auth/login');
        }
        
        // Super admin has all permissions
        if (req.user.roles && req.user.roles.some(r => r.name === 'super_admin')) {
            return next();
        }
        
        // Check if user has the permission
        if (req.user.permissionsList && req.user.permissionsList.includes(permission)) {
            return next();
        }
        
        logger.warn(`Access denied: User ${req.user.email} attempted to access ${req.originalUrl} without ${permission} permission`);
        
        if (req.xhr || req.headers.accept.includes('application/json')) {
            return res.status(403).json({ 
                success: false, 
                message: 'You do not have permission to access this resource' 
            });
        }
        
        res.status(403).render('errors/403', {
            title: 'Access Denied',
            message: 'You do not have permission to access this resource',
            layout: 'layouts/error'
        });
    };
};

/**
 * Check if user has ANY of the given permissions
 */
const hasAnyPermission = (permissions) => {
    return (req, res, next) => {
        if (!req.isAuthenticated()) {
            req.flash('error', 'Please log in to continue');
            return res.redirect('/auth/login');
        }
        
        // Super admin has all permissions
        if (req.user.roles && req.user.roles.some(r => r.name === 'super_admin')) {
            return next();
        }
        
        // Check if user has any of the permissions
        const hasAny = permissions.some(p => 
            req.user.permissionsList && req.user.permissionsList.includes(p)
        );
        
        if (hasAny) {
            return next();
        }
        
        logger.warn(`Access denied: User ${req.user.email} attempted to access ${req.originalUrl}`);
        
        if (req.xhr || req.headers.accept.includes('application/json')) {
            return res.status(403).json({ 
                success: false, 
                message: 'You do not have permission to access this resource' 
            });
        }
        
        res.status(403).render('errors/403', {
            title: 'Access Denied',
            message: 'You do not have permission to access this resource',
            layout: 'layouts/error'
        });
    };
};

/**
 * Check if user has ALL of the given permissions
 */
const hasAllPermissions = (permissions) => {
    return (req, res, next) => {
        if (!req.isAuthenticated()) {
            req.flash('error', 'Please log in to continue');
            return res.redirect('/auth/login');
        }
        
        // Super admin has all permissions
        if (req.user.roles && req.user.roles.some(r => r.name === 'super_admin')) {
            return next();
        }
        
        // Check if user has all permissions
        const hasAll = permissions.every(p => 
            req.user.permissionsList && req.user.permissionsList.includes(p)
        );
        
        if (hasAll) {
            return next();
        }
        
        logger.warn(`Access denied: User ${req.user.email} attempted to access ${req.originalUrl}`);
        
        if (req.xhr || req.headers.accept.includes('application/json')) {
            return res.status(403).json({ 
                success: false, 
                message: 'You do not have permission to access this resource' 
            });
        }
        
        res.status(403).render('errors/403', {
            title: 'Access Denied',
            message: 'You do not have permission to access this resource',
            layout: 'layouts/error'
        });
    };
};

/**
 * Check if user has specific role
 */
const hasRole = (role) => {
    return (req, res, next) => {
        if (!req.isAuthenticated()) {
            req.flash('error', 'Please log in to continue');
            return res.redirect('/auth/login');
        }
        
        // Check if user has the role
        if (req.user.roles && req.user.roles.some(r => r.name === role)) {
            return next();
        }
        
        // Super admin can access everything
        if (req.user.roles && req.user.roles.some(r => r.name === 'super_admin')) {
            return next();
        }
        
        logger.warn(`Access denied: User ${req.user.email} attempted to access ${req.originalUrl} without ${role} role`);
        
        if (req.xhr || req.headers.accept.includes('application/json')) {
            return res.status(403).json({ 
                success: false, 
                message: 'You do not have the required role to access this resource' 
            });
        }
        
        res.status(403).render('errors/403', {
            title: 'Access Denied',
            message: 'You do not have the required role to access this resource',
            layout: 'layouts/error'
        });
    };
};

/**
 * Check if user has ANY of the given roles
 */
const hasAnyRole = (roles) => {
    return (req, res, next) => {
        if (!req.isAuthenticated()) {
            req.flash('error', 'Please log in to continue');
            return res.redirect('/auth/login');
        }
        
        // Super admin can access everything
        if (req.user.roles && req.user.roles.some(r => r.name === 'super_admin')) {
            return next();
        }
        
        // Check if user has any of the roles
        const hasAny = roles.some(role => 
            req.user.roles && req.user.roles.some(r => r.name === role)
        );
        
        if (hasAny) {
            return next();
        }
        
        logger.warn(`Access denied: User ${req.user.email} attempted to access ${req.originalUrl}`);
        
        if (req.xhr || req.headers.accept.includes('application/json')) {
            return res.status(403).json({ 
                success: false, 
                message: 'You do not have the required role to access this resource' 
            });
        }
        
        res.status(403).render('errors/403', {
            title: 'Access Denied',
            message: 'You do not have the required role to access this resource',
            layout: 'layouts/error'
        });
    };
};

/**
 * Admin only middleware
 */
const isAdmin = hasAnyRole(['super_admin', 'admin']);

/**
 * Module access middleware factory
 */
const hasModuleAccess = (moduleName) => {
    return hasAnyPermission([
        `${moduleName}.view`,
        `${moduleName}.create`,
        `${moduleName}.edit`,
        `${moduleName}.delete`
    ]);
};

module.exports = {
    isAuthenticated,
    isNotAuthenticated,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    hasRole,
    hasAnyRole,
    isAdmin,
    hasModuleAccess
};
