/**
 * Leave Request Model
 */

module.exports = (sequelize, DataTypes) => {
    const LeaveRequest = sequelize.define('LeaveRequest', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        requestNumber: {
            type: DataTypes.STRING(20),
            unique: true,
            allowNull: false,
            field: 'request_number'
        },
        employeeId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'employee_id'
        },
        leaveType: {
            type: DataTypes.ENUM('casual', 'sick', 'privilege', 'maternity', 'paternity', 'unpaid', 'other'),
            allowNull: false,
            field: 'leave_type'
        },
        startDate: {
            type: DataTypes.DATEONLY,
            allowNull: false,
            field: 'start_date'
        },
        endDate: {
            type: DataTypes.DATEONLY,
            allowNull: false,
            field: 'end_date'
        },
        numberOfDays: {
            type: DataTypes.DECIMAL(5, 1),
            allowNull: false,
            field: 'number_of_days'
        },
        isHalfDay: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
            field: 'is_half_day'
        },
        halfDayType: {
            type: DataTypes.ENUM('first_half', 'second_half'),
            allowNull: true,
            field: 'half_day_type'
        },
        reason: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        status: {
            type: DataTypes.ENUM('pending', 'approved', 'rejected', 'cancelled'),
            defaultValue: 'pending'
        },
        approvedById: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'approved_by_id'
        },
        approvedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'approved_at'
        },
        approverComments: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'approver_comments'
        },
        attachments: {
            type: DataTypes.ARRAY(DataTypes.STRING),
            defaultValue: []
        }
    }, {
        tableName: 'leave_requests',
        timestamps: true,
        paranoid: true,
        hooks: {
            beforeCreate: async (request) => {
                if (!request.requestNumber) {
                    const count = await sequelize.models.LeaveRequest.count();
                    request.requestNumber = `LR${String(count + 1).padStart(8, '0')}`;
                }
            }
        }
    });

    return LeaveRequest;
};
