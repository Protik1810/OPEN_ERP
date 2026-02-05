/**
 * Timesheet Model
 */

module.exports = (sequelize, DataTypes) => {
    const Timesheet = sequelize.define('Timesheet', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        employeeId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'employee_id'
        },
        date: {
            type: DataTypes.DATEONLY,
            allowNull: false
        },
        clockIn: {
            type: DataTypes.TIME,
            allowNull: true,
            field: 'clock_in'
        },
        clockOut: {
            type: DataTypes.TIME,
            allowNull: true,
            field: 'clock_out'
        },
        breakMinutes: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
            field: 'break_minutes'
        },
        totalHours: {
            type: DataTypes.DECIMAL(5, 2),
            defaultValue: 0,
            field: 'total_hours'
        },
        regularHours: {
            type: DataTypes.DECIMAL(5, 2),
            defaultValue: 0,
            field: 'regular_hours'
        },
        overtimeHours: {
            type: DataTypes.DECIMAL(5, 2),
            defaultValue: 0,
            field: 'overtime_hours'
        },
        status: {
            type: DataTypes.ENUM('present', 'absent', 'half_day', 'weekend', 'holiday', 'leave'),
            defaultValue: 'present'
        },
        notes: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        approvalStatus: {
            type: DataTypes.ENUM('pending', 'approved', 'rejected'),
            defaultValue: 'pending',
            field: 'approval_status'
        },
        approvedById: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'approved_by_id'
        }
    }, {
        tableName: 'timesheets',
        timestamps: true,
        indexes: [
            {
                unique: true,
                fields: ['employee_id', 'date']
            }
        ]
    });

    return Timesheet;
};
