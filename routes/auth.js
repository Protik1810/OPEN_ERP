/**
 * Authentication Routes
 * Password reset functionality with email tokens
 */

const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const passport = require('passport');
const { body, validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');
const { asyncHandler } = require('../middleware/errorHandler');
const { User } = require('../models');
const emailService = require('../services/emailService');
const { Op } = require('sequelize');

// Initialize email service
emailService.init();

// Rate limiter for login attempts: 10 requests per 15 minutes per IP
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10,
    message: 'Too many login attempts from this IP, please try again after 15 minutes.',
    standardHeaders: true,
    legacyHeaders: false,
});

// Rate limiter for password reset: 5 requests per hour per IP
const passwordResetLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 5,
    message: 'Too many password reset requests from this IP, please try again after 1 hour.',
    standardHeaders: true,
    legacyHeaders: false,
});

/**
 * GET /auth/login
 */
router.get('/login', (req, res) => {
    if (req.isAuthenticated()) {
        return res.redirect('/dashboard');
    }
    res.render('auth/login', {
        title: 'Login',
        layout: 'layouts/auth'
    });
});

/**
 * POST /auth/login
 */
router.post('/login', loginLimiter, (req, res, next) => {
    passport.authenticate('local', (err, user, info) => {
        if (err) {
            req.flash('error', 'An error occurred during login');
            return res.redirect('/auth/login');
        }
        if (!user) {
            req.flash('error', info?.message || 'Invalid credentials');
            return res.redirect('/auth/login');
        }
        req.logIn(user, (err) => {
            if (err) {
                req.flash('error', 'Login failed');
                return res.redirect('/auth/login');
            }
            // Update last login
            user.update({ lastLoginAt: new Date() });
            req.flash('success', `Welcome back, ${user.firstName}!`);
            return res.redirect('/dashboard');
        });
    })(req, res, next);
});

/**
 * GET /auth/logout
 */
router.get('/logout', (req, res) => {
    req.logout((err) => {
        if (err) {
            req.flash('error', 'Logout failed');
            return res.redirect('/dashboard');
        }
        req.flash('success', 'You have been logged out');
        res.redirect('/auth/login');
    });
});

/**
 * GET /auth/forgot-password
 */
router.get('/forgot-password', (req, res) => {
    res.render('auth/forgot-password', {
        title: 'Forgot Password',
        layout: 'layouts/auth'
    });
});

/**
 * POST /auth/forgot-password
 */
router.post('/forgot-password', passwordResetLimiter, [
    body('email').isEmail().normalizeEmail()
], asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        req.flash('error', 'Please enter a valid email address');
        return res.redirect('/auth/forgot-password');
    }

    const { email } = req.body;
    const user = await User.findOne({ where: { email } });

    if (user) {
        // Generate reset token
        const resetToken = crypto.randomBytes(32).toString('hex');
        const resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');
        const resetTokenExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

        await user.update({
            resetToken: resetTokenHash,
            resetTokenExpiry
        });

        // Send email
        const resetUrl = `${req.protocol}://${req.get('host')}/auth/reset-password/${resetToken}`;
        await emailService.sendPasswordReset(user, resetToken, resetUrl);
    }

    // Always show success to prevent email enumeration
    req.flash('success', 'If an account exists with that email, a password reset link has been sent.');
    res.redirect('/auth/login');
}));

/**
 * GET /auth/reset-password/:token
 */
router.get('/reset-password/:token', asyncHandler(async (req, res) => {
    const resetTokenHash = crypto.createHash('sha256').update(req.params.token).digest('hex');

    const user = await User.findOne({
        where: {
            resetToken: resetTokenHash,
            resetTokenExpiry: { [Op.gt]: new Date() }
        }
    });

    if (!user) {
        req.flash('error', 'Password reset link is invalid or has expired');
        return res.redirect('/auth/forgot-password');
    }

    res.render('auth/reset-password', {
        title: 'Reset Password',
        token: req.params.token,
        layout: 'layouts/auth'
    });
}));

/**
 * POST /auth/reset-password/:token
 */
router.post('/reset-password/:token', [
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('confirmPassword').custom((value, { req }) => value === req.body.password).withMessage('Passwords must match')
], asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        req.flash('error', errors.array()[0].msg);
        return res.redirect(`/auth/reset-password/${req.params.token}`);
    }

    const resetTokenHash = crypto.createHash('sha256').update(req.params.token).digest('hex');

    const user = await User.findOne({
        where: {
            resetToken: resetTokenHash,
            resetTokenExpiry: { [Op.gt]: new Date() }
        }
    });

    if (!user) {
        req.flash('error', 'Password reset link is invalid or has expired');
        return res.redirect('/auth/forgot-password');
    }

    // Update password
    const hashedPassword = await bcrypt.hash(req.body.password, 12);
    await user.update({
        password: hashedPassword,
        resetToken: null,
        resetTokenExpiry: null
    });

    req.flash('success', 'Password has been reset. You can now login.');
    res.redirect('/auth/login');
}));

module.exports = router;
