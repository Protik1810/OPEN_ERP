/**
 * Lead Model
 */

module.exports = (sequelize, DataTypes) => {
    const Lead = sequelize.define('Lead', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        leadNumber: {
            type: DataTypes.STRING(20),
            unique: true,
            allowNull: false,
            field: 'lead_number'
        },
        // Contact info
        firstName: {
            type: DataTypes.STRING(50),
            allowNull: false,
            field: 'first_name'
        },
        lastName: {
            type: DataTypes.STRING(50),
            allowNull: true,
            field: 'last_name'
        },
        email: {
            type: DataTypes.STRING(100),
            allowNull: true
        },
        phone: {
            type: DataTypes.STRING(20),
            allowNull: true
        },
        mobile: {
            type: DataTypes.STRING(20),
            allowNull: true
        },
        // Company info
        company: {
            type: DataTypes.STRING(200),
            allowNull: true
        },
        jobTitle: {
            type: DataTypes.STRING(100),
            allowNull: true,
            field: 'job_title'
        },
        website: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        // Lead details
        source: {
            type: DataTypes.STRING(50),
            allowNull: true,
            comment: 'Website, Referral, Advertisement, etc.'
        },
        status: {
            type: DataTypes.ENUM('new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost'),
            defaultValue: 'new'
        },
        leadScore: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
            field: 'lead_score'
        },
        estimatedValue: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'estimated_value'
        },
        // Assignment
        assignedToId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'assigned_to_id'
        },
        // Address
        address: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        city: {
            type: DataTypes.STRING(100),
            allowNull: true
        },
        state: {
            type: DataTypes.STRING(100),
            allowNull: true
        },
        postalCode: {
            type: DataTypes.STRING(10),
            allowNull: true,
            field: 'postal_code'
        },
        country: {
            type: DataTypes.STRING(100),
            defaultValue: 'India'
        },
        // Conversion
        convertedCustomerId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'converted_customer_id'
        },
        convertedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'converted_at'
        },
        // Additional
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        tags: {
            type: DataTypes.ARRAY(DataTypes.STRING),
            defaultValue: []
        },
        lastContactedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'last_contacted_at'
        },
        nextFollowUpAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'next_follow_up_at'
        },
        createdById: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'created_by_id'
        }
    }, {
        tableName: 'leads',
        timestamps: true,
        paranoid: true,
        hooks: {
            beforeCreate: async (lead) => {
                if (!lead.leadNumber) {
                    const count = await sequelize.models.Lead.count();
                    lead.leadNumber = `LEAD${String(count + 1).padStart(6, '0')}`;
                }
            }
        }
    });

    return Lead;
};
