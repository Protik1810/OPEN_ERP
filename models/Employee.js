/**
 * Employee Model
 */

module.exports = (sequelize, DataTypes) => {
    const Employee = sequelize.define('Employee', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        employeeNumber: {
            type: DataTypes.STRING(20),
            unique: true,
            allowNull: false,
            field: 'employee_number'
        },
        userId: {
            type: DataTypes.UUID,
            allowNull: true,
            unique: true,
            field: 'user_id'
        },
        // Personal Info
        firstName: {
            type: DataTypes.STRING(50),
            allowNull: false,
            field: 'first_name'
        },
        lastName: {
            type: DataTypes.STRING(50),
            allowNull: false,
            field: 'last_name'
        },
        email: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        phone: {
            type: DataTypes.STRING(20),
            allowNull: true
        },
        mobile: {
            type: DataTypes.STRING(20),
            allowNull: true
        },
        dateOfBirth: {
            type: DataTypes.DATEONLY,
            allowNull: true,
            field: 'date_of_birth'
        },
        gender: {
            type: DataTypes.ENUM('male', 'female', 'other'),
            allowNull: true
        },
        maritalStatus: {
            type: DataTypes.ENUM('single', 'married', 'divorced', 'widowed'),
            allowNull: true,
            field: 'marital_status'
        },
        nationality: {
            type: DataTypes.STRING(50),
            defaultValue: 'Indian'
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
        // Employment
        departmentId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'department_id'
        },
        jobTitle: {
            type: DataTypes.STRING(100),
            allowNull: true,
            field: 'job_title'
        },
        employmentType: {
            type: DataTypes.ENUM('full_time', 'part_time', 'contract', 'intern'),
            defaultValue: 'full_time',
            field: 'employment_type'
        },
        joinDate: {
            type: DataTypes.DATEONLY,
            allowNull: true,
            field: 'join_date'
        },
        confirmationDate: {
            type: DataTypes.DATEONLY,
            allowNull: true,
            field: 'confirmation_date'
        },
        terminationDate: {
            type: DataTypes.DATEONLY,
            allowNull: true,
            field: 'termination_date'
        },
        managerId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'manager_id'
        },
        // Salary
        basicSalary: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0,
            field: 'basic_salary'
        },
        salaryFrequency: {
            type: DataTypes.ENUM('monthly', 'weekly', 'hourly'),
            defaultValue: 'monthly',
            field: 'salary_frequency'
        },
        // Bank details
        bankName: {
            type: DataTypes.STRING(100),
            allowNull: true,
            field: 'bank_name'
        },
        bankAccountNumber: {
            type: DataTypes.STRING(30),
            allowNull: true,
            field: 'bank_account_number'
        },
        bankIfscCode: {
            type: DataTypes.STRING(15),
            allowNull: true,
            field: 'bank_ifsc_code'
        },
        // ID documents
        panNumber: {
            type: DataTypes.STRING(15),
            allowNull: true,
            field: 'pan_number'
        },
        aadharNumber: {
            type: DataTypes.STRING(20),
            allowNull: true,
            field: 'aadhar_number'
        },
        uanNumber: {
            type: DataTypes.STRING(20),
            allowNull: true,
            field: 'uan_number',
            comment: 'PF UAN Number'
        },
        esiNumber: {
            type: DataTypes.STRING(20),
            allowNull: true,
            field: 'esi_number'
        },
        // Status
        status: {
            type: DataTypes.ENUM('active', 'on_leave', 'terminated', 'resigned'),
            defaultValue: 'active'
        },
        // Additional
        photo: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        emergencyContact: {
            type: DataTypes.JSONB,
            allowNull: true,
            field: 'emergency_contact'
        },
        notes: {
            type: DataTypes.TEXT,
            allowNull: true
        }
    }, {
        tableName: 'employees',
        timestamps: true,
        paranoid: true,
        hooks: {
            beforeCreate: async (employee) => {
                if (!employee.employeeNumber) {
                    const count = await sequelize.models.Employee.count();
                    employee.employeeNumber = `EMP${String(count + 1).padStart(5, '0')}`;
                }
            }
        }
    });

    // Virtual for full name
    Employee.prototype.getFullName = function() {
        return `${this.firstName} ${this.lastName}`;
    };

    return Employee;
};
