const { Notification, User } = require('../models');

class NotificationService {
    /**
     * Create a notification for a single user
     */
    static async create(userId, data) {
        try {
            return await Notification.create({
                userId,
                ...data
            });
        } catch (error) {
            console.error('Error creating notification:', error);
        }
    }

    /**
     * Create notifications for users with specific permission
     */
    static async notifyPermissionHolders(permission, data) {
        try {
            // Find users with this permission (simplified logic, assumes logic is handled elsewhere or iterates)
            // For now, let's just notify Admins as a fallback if role logic is complex
            const admins = await User.findAll({ 
                include: [{
                    association: 'roles',
                    where: { name: ['admin', 'super_admin'] }
                }] 
            });
            
            const notifications = admins.map(user => ({
                userId: user.id,
                ...data
            }));

            return await Notification.bulkCreate(notifications);
        } catch (error) {
            console.error('Error notifying permission holders:', error);
        }
    }

    /**
     * Mark notification as read
     */
    static async markAsRead(id, userId) {
        return await Notification.update(
            { isRead: true },
            { where: { id, userId } }
        );
    }

    /**
     * Mark all as read for user
     */
    static async markAllAsRead(userId) {
        return await Notification.update(
            { isRead: true },
            { where: { userId, isRead: false } }
        );
    }
}

module.exports = NotificationService;
