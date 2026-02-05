/**
 * Document Upload Model
 * Tracks uploaded documents for AI extraction and user review
 */

module.exports = (sequelize, DataTypes) => {
    const DocumentUpload = sequelize.define('DocumentUpload', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        userId: {
            type: DataTypes.UUID,
            allowNull: false,
            references: {
                model: 'users',
                key: 'id'
            }
        },
        documentType: {
            type: DataTypes.ENUM('invoice', 'purchase_order', 'challan', 'payment_advice'),
            allowNull: false
        },
        originalFilename: {
            type: DataTypes.STRING(255),
            allowNull: false
        },
        filePath: {
            type: DataTypes.STRING(500),
            allowNull: false
        },
        fileSize: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        mimeType: {
            type: DataTypes.STRING(100),
            allowNull: true
        },
        extractedData: {
            type: DataTypes.JSONB,
            allowNull: true,
            defaultValue: null,
            comment: 'AI-extracted data from the document'
        },
        correctedData: {
            type: DataTypes.JSONB,
            allowNull: true,
            defaultValue: null,
            comment: 'User-corrected data after review'
        },
        status: {
            type: DataTypes.ENUM('uploading', 'processing', 'pending_review', 'approved', 'rejected', 'error'),
            defaultValue: 'uploading'
        },
        errorMessage: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        createdRecordId: {
            type: DataTypes.UUID,
            allowNull: true,
            comment: 'ID of the record created after approval (invoice, PO, etc.)'
        },
        createdRecordType: {
            type: DataTypes.STRING(50),
            allowNull: true,
            comment: 'Type of record created (Invoice, PurchaseOrder, etc.)'
        },
        processingTime: {
            type: DataTypes.INTEGER,
            allowNull: true,
            comment: 'Time taken for AI extraction in milliseconds'
        }
    }, {
        tableName: 'document_uploads',
        timestamps: true,
        indexes: [
            { fields: ['userId'] },
            { fields: ['status'] },
            { fields: ['documentType'] },
            { fields: ['createdAt'] }
        ]
    });

    return DocumentUpload;
};
