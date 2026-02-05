/**
 * Journal Entry Model
 */

module.exports = (sequelize, DataTypes) => {
    const JournalEntry = sequelize.define('JournalEntry', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        entryNumber: {
            type: DataTypes.STRING(20),
            unique: true,
            allowNull: false,
            field: 'entry_number'
        },
        entryDate: {
            type: DataTypes.DATEONLY,
            allowNull: false,
            field: 'entry_date'
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        reference: {
            type: DataTypes.STRING(100),
            allowNull: true,
            comment: 'Invoice number, PO number, etc.'
        },
        sourceType: {
            type: DataTypes.STRING(50),
            allowNull: true,
            field: 'source_type',
            comment: 'Invoice, Bill, Payment, etc.'
        },
        sourceId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'source_id'
        },
        totalDebit: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'total_debit'
        },
        totalCredit: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'total_credit'
        },
        status: {
            type: DataTypes.ENUM('draft', 'posted', 'reversed'),
            defaultValue: 'draft'
        },
        postedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'posted_at'
        },
        postedById: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'posted_by_id'
        },
        reversedEntryId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'reversed_entry_id'
        },
        attachments: {
            type: DataTypes.ARRAY(DataTypes.STRING),
            defaultValue: []
        },
        createdById: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'created_by_id'
        }
    }, {
        tableName: 'journal_entries',
        timestamps: true,
        paranoid: true,
        hooks: {
            beforeCreate: async (entry) => {
                if (!entry.entryNumber) {
                    const count = await sequelize.models.JournalEntry.count();
                    entry.entryNumber = `JE${String(count + 1).padStart(8, '0')}`;
                }
            }
        }
    });

    return JournalEntry;
};
