/**
 * Profile Routes
 */

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { isAuthenticated } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { User } = require('../models');

// GET /profile - View profile
router.get('/', isAuthenticated, asyncHandler(async (req, res) => {
    const user = await User.findByPk(req.user.id, {
        include: ['role']
    });
    
    res.render('profile/index', {
        title: 'My Profile',
        user,
        layout: 'layouts/main'
    });
}));

// POST /profile - Update profile
router.post('/', isAuthenticated, asyncHandler(async (req, res) => {
    const { firstName, lastName, phone } = req.body;
    
    await User.update(
        { firstName, lastName, phone },
        { where: { id: req.user.id } }
    );
    
    req.flash('success', 'Profile updated successfully');
    res.redirect('/profile');
}));

// POST /profile/password - Change password
router.post('/password', isAuthenticated, asyncHandler(async (req, res) => {
    const { currentPassword, newPassword, confirmPassword } = req.body;
    
    const user = await User.findByPk(req.user.id);
    
    // Validate current password
    const isValid = await bcrypt.compare(currentPassword, user.password);
    if (!isValid) {
        req.flash('error', 'Current password is incorrect');
        return res.redirect('/profile');
    }
    
    // Validate new password match
    if (newPassword !== confirmPassword) {
        req.flash('error', 'New passwords do not match');
        return res.redirect('/profile');
    }
    
    // Hash and update password
    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await user.update({ password: hashedPassword });
    
    req.flash('success', 'Password changed successfully');
    res.redirect('/profile');
}));

// POST /profile/preferences - Update preferences
router.post('/preferences', isAuthenticated, asyncHandler(async (req, res) => {
    const { language, timezone, emailNotifications } = req.body;
    
    // Store preferences (could be in user model or separate preferences table)
    await User.update(
        { 
            preferences: {
                language: language || 'en',
                timezone: timezone || 'Asia/Kolkata',
                emailNotifications: emailNotifications === 'on'
            }
        },
        { where: { id: req.user.id } }
    );
    
    req.flash('success', 'Preferences saved');
    res.redirect('/profile');
}));

module.exports = router;
