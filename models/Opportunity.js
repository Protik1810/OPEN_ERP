/**
 * Opportunity Model
 */

module.exports = (sequelize, DataTypes) => {
    const Opportunity = sequelize.define('Opportunity', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        opportunityNumber: {
            type: DataTypes.STRING(20),
            unique: true,
            allowNull: false,
            field: 'opportunity_number'
        },
        name: {
            type: DataTypes.STRING(200),
            allowNull: false
        },
        leadId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'lead_id'
        },
        customerId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'customer_id'
        },
        // Opportunity details
        stage: {
            type: DataTypes.ENUM('qualification', 'needs_analysis', 'proposal', 'negotiation', 'closed_won', 'closed_lost'),
            defaultValue: 'qualification'
        },
        probability: {
            type: DataTypes.INTEGER,
            defaultValue: 10,
            comment: 'Win probability percentage'
        },
        amount: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0
        },
        expectedCloseDate: {
            type: DataTypes.DATEONLY,
            allowNull: true,
            field: 'expected_close_date'
        },
        // Assignment
        ownerId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'owner_id'
        },
        // Source
        source: {
            type: DataTypes.STRING(50),
            allowNull: true
        },
        campaignId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'campaign_id'
        },
        // Competitor
        competitors: {
            type: DataTypes.ARRAY(DataTypes.STRING),
            defaultValue: []
        },
        // Close info
        closedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'closed_at'
        },
        lostReason: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'lost_reason'
        },
        // Additional
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        notes: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        tags: {
            type: DataTypes.ARRAY(DataTypes.STRING),
            defaultValue: []
        },
        nextStepDescription: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'next_step_description'
        },
        nextStepDate: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'next_step_date'
        },
        createdById: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'created_by_id'
        }
    }, {
        tableName: 'opportunities',
        timestamps: true,
        paranoid: true,
        hooks: {
            beforeCreate: async (opp) => {
                if (!opp.opportunityNumber) {
                    const count = await sequelize.models.Opportunity.count();
                    opp.opportunityNumber = `OPP${String(count + 1).padStart(6, '0')}`;
                }
            }
        }
    });

    return Opportunity;
};
