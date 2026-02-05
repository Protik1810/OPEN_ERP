const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { Notification } = require('../models');
const NotificationService = require('../services/notificationService');

// Get all notifications
router.get('/', isAuthenticated, asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const offset = (page - 1) * limit;

    const { count, rows: allNotifications } = await Notification.findAndCountAll({
        where: { userId: req.user.id },
        order: [['createdAt', 'DESC']],
        limit,
        offset
    });

    res.render('notifications/index', {
        title: 'All Notifications',
        allNotifications,
        currentPage: page,
        totalPages: Math.ceil(count / limit),
        totalCount: count,
        layout: 'layouts/main'
    });
}));

// Mark all as read
router.get('/mark-all-read', isAuthenticated, asyncHandler(async (req, res) => {
    await NotificationService.markAllAsRead(req.user.id);
    req.flash('success', 'All active notifications marked as read');
    res.redirect('back');
}));

// Mark single as read (AJAX support if needed, but simple redirect for now)
router.get('/:id/read', isAuthenticated, asyncHandler(async (req, res) => {
    await NotificationService.markAsRead(req.params.id, req.user.id);
    res.redirect('back');
}));

module.exports = router;
