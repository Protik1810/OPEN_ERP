/**
 * Email Service
 * Uses Nodemailer for sending emails
 */

const nodemailer = require('nodemailer');
const path = require('path');
const logger = require('../config/logger');

class EmailService {
    constructor() {
        this.transporter = null;
        this.initialized = false;
    }

    /**
     * Initialize the email transporter
     */
    init() {
        if (this.initialized) return;

        const config = {
            host: process.env.SMTP_HOST || 'smtp.gmail.com',
            port: parseInt(process.env.SMTP_PORT) || 587,
            secure: process.env.SMTP_SECURE === 'true',
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS
            }
        };

        // Only create transporter if credentials are set
        if (config.auth.user && config.auth.pass) {
            this.transporter = nodemailer.createTransport(config);
            this.initialized = true;
            logger.info('Email service initialized');
        } else {
            logger.warn('Email service not configured - SMTP credentials missing');
        }
    }

    /**
     * Send an email
     */
    async send(options) {
        if (!this.transporter) {
            logger.warn('Email not sent - service not configured');
            return { success: false, error: 'Email service not configured' };
        }

        try {
            const mailOptions = {
                from: options.from || `"${process.env.APP_NAME || 'WTL ERP'}" <${process.env.SMTP_USER}>`,
                to: options.to,
                subject: options.subject,
                text: options.text,
                html: options.html,
                attachments: options.attachments || []
            };

            const result = await this.transporter.sendMail(mailOptions);
            logger.info(`Email sent to ${options.to}: ${result.messageId}`);
            return { success: true, messageId: result.messageId };
        } catch (error) {
            logger.error(`Email error: ${error.message}`);
            return { success: false, error: error.message };
        }
    }

    /**
     * Send password reset email
     */
    async sendPasswordReset(user, resetToken, resetUrl) {
        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #333;">Password Reset Request</h2>
                <p>Hello ${user.firstName},</p>
                <p>You requested to reset your password. Click the button below to proceed:</p>
                <p style="text-align: center; margin: 30px 0;">
                    <a href="${resetUrl}" style="background-color: #0d6efd; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px;">Reset Password</a>
                </p>
                <p>This link will expire in 1 hour.</p>
                <p>If you didn't request this, please ignore this email.</p>
                <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
                <p style="color: #666; font-size: 12px;">WTL ERP System</p>
            </div>
        `;

        return this.send({
            to: user.email,
            subject: 'Password Reset - WTL ERP',
            html
        });
    }

    /**
     * Send invoice email with PDF attachment
     */
    async sendInvoice(customer, invoice, pdfPath) {
        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #333;">Invoice #${invoice.invoiceNumber}</h2>
                <p>Dear ${customer.name},</p>
                <p>Please find attached your invoice.</p>
                <table style="width: 100%; margin: 20px 0; border-collapse: collapse;">
                    <tr><td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Invoice Number:</strong></td><td style="padding: 8px; border-bottom: 1px solid #eee;">${invoice.invoiceNumber}</td></tr>
                    <tr><td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Invoice Date:</strong></td><td style="padding: 8px; border-bottom: 1px solid #eee;">${new Date(invoice.invoiceDate).toLocaleDateString('en-IN')}</td></tr>
                    <tr><td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Due Date:</strong></td><td style="padding: 8px; border-bottom: 1px solid #eee;">${new Date(invoice.dueDate).toLocaleDateString('en-IN')}</td></tr>
                    <tr><td style="padding: 8px;"><strong>Amount Due:</strong></td><td style="padding: 8px; font-size: 18px; color: #0d6efd;">₹${invoice.totalAmount.toLocaleString('en-IN')}</td></tr>
                </table>
                <p>Thank you for your business!</p>
                <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
                <p style="color: #666; font-size: 12px;">WTL ERP System</p>
            </div>
        `;

        return this.send({
            to: customer.email,
            subject: `Invoice #${invoice.invoiceNumber} - WTL ERP`,
            html,
            attachments: pdfPath ? [{ filename: `Invoice_${invoice.invoiceNumber}.pdf`, path: pdfPath }] : []
        });
    }

    /**
     * Send leave request notification
     */
    async sendLeaveNotification(employee, leaveRequest, approverEmail) {
        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #333;">Leave Request Notification</h2>
                <p>${employee.firstName} ${employee.lastName} has submitted a leave request:</p>
                <table style="width: 100%; margin: 20px 0; border-collapse: collapse;">
                    <tr><td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Type:</strong></td><td style="padding: 8px; border-bottom: 1px solid #eee;">${leaveRequest.leaveType}</td></tr>
                    <tr><td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>From:</strong></td><td style="padding: 8px; border-bottom: 1px solid #eee;">${new Date(leaveRequest.startDate).toLocaleDateString('en-IN')}</td></tr>
                    <tr><td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>To:</strong></td><td style="padding: 8px; border-bottom: 1px solid #eee;">${new Date(leaveRequest.endDate).toLocaleDateString('en-IN')}</td></tr>
                    <tr><td style="padding: 8px;"><strong>Reason:</strong></td><td style="padding: 8px;">${leaveRequest.reason || 'N/A'}</td></tr>
                </table>
                <p>Please login to approve or reject this request.</p>
                <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
                <p style="color: #666; font-size: 12px;">WTL ERP System</p>
            </div>
        `;

        return this.send({
            to: approverEmail,
            subject: `Leave Request - ${employee.firstName} ${employee.lastName}`,
            html
        });
    }

    /**
     * Send low stock alert
     */
    async sendLowStockAlert(product, currentStock, adminEmail) {
        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #dc3545;">⚠️ Low Stock Alert</h2>
                <p>The following product is running low on stock:</p>
                <table style="width: 100%; margin: 20px 0; border-collapse: collapse;">
                    <tr><td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Product:</strong></td><td style="padding: 8px; border-bottom: 1px solid #eee;">${product.name}</td></tr>
                    <tr><td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>SKU:</strong></td><td style="padding: 8px; border-bottom: 1px solid #eee;">${product.sku}</td></tr>
                    <tr><td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Current Stock:</strong></td><td style="padding: 8px; border-bottom: 1px solid #eee; color: #dc3545; font-weight: bold;">${currentStock}</td></tr>
                    <tr><td style="padding: 8px;"><strong>Reorder Level:</strong></td><td style="padding: 8px;">${product.reorderLevel}</td></tr>
                </table>
                <p>Please reorder soon to avoid stockouts.</p>
                <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
                <p style="color: #666; font-size: 12px;">WTL ERP System</p>
            </div>
        `;

        return this.send({
            to: adminEmail,
            subject: `Low Stock Alert: ${product.name}`,
            html
        });
    }
}

module.exports = new EmailService();
