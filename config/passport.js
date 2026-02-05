/**
 * Passport.js Authentication Configuration
 */

const passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;
const { User, Role, Permission } = require('../models');
const logger = require('./logger');

// Local Strategy for username/email + password authentication
passport.use(new LocalStrategy(
    {
        usernameField: 'email',
        passwordField: 'password'
    },
    async (email, password, done) => {
        try {
            // Find user by email
            const user = await User.findOne({
                where: { email: email.toLowerCase() },
                include: [{
                    model: Role,
                    as: 'roles',
                    include: [{
                        model: Permission,
                        as: 'permissions'
                    }]
                }]
            });

            if (!user) {
                return done(null, false, { message: 'Invalid email or password' });
            }

            // Check if user is active
            if (!user.isActive) {
                return done(null, false, { message: 'Your account has been deactivated' });
            }

            // Validate password
            const isValid = await user.validatePassword(password);
            if (!isValid) {
                return done(null, false, { message: 'Invalid email or password' });
            }

            // Update last login
            await user.update({ lastLogin: new Date() });

            logger.info(`User ${user.email} logged in successfully`);
            return done(null, user);
        } catch (error) {
            logger.error('Passport authentication error:', error);
            return done(error);
        }
    }
));

// Serialize user to session
passport.serializeUser((user, done) => {
    done(null, user.id);
});

// Deserialize user from session
passport.deserializeUser(async (id, done) => {
    try {
        const user = await User.findByPk(id, {
            include: [{
                model: Role,
                as: 'roles',
                include: [{
                    model: Permission,
                    as: 'permissions'
                }]
            }]
        });

        if (!user) {
            return done(null, false);
        }

        // Extract permissions from roles
        const permissions = new Set();
        if (user.roles) {
            user.roles.forEach(role => {
                if (role.permissions) {
                    role.permissions.forEach(permission => {
                        permissions.add(permission.name);
                    });
                }
            });
        }
        user.permissionsList = Array.from(permissions);

        done(null, user);
    } catch (error) {
        logger.error('Passport deserialization error:', error);
        done(error);
    }
});

module.exports = passport;
