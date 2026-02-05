// Database seed script

const { sequelize, User, Role, Permission } = require('../models');
const { PERMISSIONS, MODULES } = require('../config/constants');
const logger = require('../config/logger');

async function seed() {
    try {
        logger.info('Starting database seed...');

        // Sync database (create tables)
        await sequelize.sync({ alter: true });
        logger.info('Database synced successfully');

        // Create permissions from PERMISSIONS constant
        logger.info('Creating permissions...');
        const permissionEntries = Object.entries(PERMISSIONS);
        
        for (const [key, name] of permissionEntries) {
            const [module] = name.split('.');
            await Permission.findOrCreate({
                where: { name },
                defaults: {
                    name,
                    displayName: key.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase()),
                    description: `Permission to ${name.replace('.', ' ')}`,
                    module,
                    isActive: true
                }
            });
        }
        logger.info(`${permissionEntries.length} permissions created/verified`);

        // Create roles
        logger.info('Creating roles...');
        const rolesData = [
            { name: 'super_admin', displayName: 'Super Administrator', level: 100, description: 'Full system access' },
            { name: 'admin', displayName: 'Administrator', level: 90, description: 'System administration' },
            { name: 'manager', displayName: 'Manager', level: 50, description: 'Department management' },
            { name: 'accountant', displayName: 'Accountant', level: 40, description: 'Finance module access' },
            { name: 'sales_rep', displayName: 'Sales Representative', level: 30, description: 'Sales module access' },
            { name: 'hr_manager', displayName: 'HR Manager', level: 40, description: 'HR module access' },
            { name: 'warehouse_manager', displayName: 'Warehouse Manager', level: 40, description: 'Inventory access' },
            { name: 'user', displayName: 'User', level: 1, description: 'Basic user access' }
        ];

        const roles = {};
        for (const roleData of rolesData) {
            const [role] = await Role.findOrCreate({
                where: { name: roleData.name },
                defaults: roleData
            });
            roles[roleData.name] = role;
        }
        logger.info('Roles created');

        // Assign all permissions to super_admin
        const superAdmin = roles['super_admin'];
        const allPermissions = await Permission.findAll();
        await superAdmin.setPermissions(allPermissions);
        logger.info('Super admin permissions assigned');

        // Create default super admin user
        const [adminUser, created] = await User.findOrCreate({
            where: { email: 'admin@wtl.com' },
            defaults: {
                username: 'admin',
                email: 'admin@wtl.com',
                password: 'Admin@123',
                firstName: 'System',
                lastName: 'Administrator',
                isActive: true,
                isEmailVerified: true
            }
        });

        if (created) {
            await adminUser.addRole(superAdmin);
            logger.info('Default admin user created: admin@wtl.com / Admin@123');
        } else {
            logger.info('Admin user already exists');
        }

        logger.info('Database seed completed successfully');
        process.exit(0);
    } catch (error) {
        logger.error('Seed error:', error);
        process.exit(1);
    }
}

seed();
