/**
 * Gemini AI Service
 * Handles document data extraction using Google Gemini Vision API
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs');
const path = require('path');

class GeminiService {
    constructor() {
        this.apiKey = process.env.GEMINI_API_KEY;
        if (!this.apiKey) {
            console.warn('GEMINI_API_KEY not set. AI document extraction will not work.');
        }
        this.genAI = this.apiKey ? new GoogleGenerativeAI(this.apiKey) : null;
        this.model = this.genAI ? this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' }) : null;
    }

    /**
     * Convert file to base64 for Gemini API
     */
    fileToGenerativePart(filePath, mimeType) {
        const fileBuffer = fs.readFileSync(filePath);
        return {
            inlineData: {
                data: fileBuffer.toString('base64'),
                mimeType
            }
        };
    }

    /**
     * Get MIME type from file extension
     */
    getMimeType(filePath) {
        const ext = path.extname(filePath).toLowerCase();
        const mimeTypes = {
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.png': 'image/png',
            '.gif': 'image/gif',
            '.webp': 'image/webp',
            '.pdf': 'application/pdf'
        };
        return mimeTypes[ext] || 'image/jpeg';
    }

    /**
     * Extract invoice data from document image
     */
    async extractInvoiceData(filePath) {
        if (!this.model) {
            throw new Error('Gemini AI not configured. Please set GEMINI_API_KEY.');
        }

        const prompt = `Analyze this invoice document and extract the following information in JSON format:
{
    "vendorName": "Name of the vendor/supplier",
    "vendorAddress": "Full address of vendor",
    "vendorGstin": "GSTIN number if visible",
    "invoiceNumber": "Invoice number",
    "invoiceDate": "Invoice date in YYYY-MM-DD format",
    "dueDate": "Due date if mentioned in YYYY-MM-DD format",
    "customerName": "Customer/Bill To name",
    "customerAddress": "Customer address",
    "customerGstin": "Customer GSTIN if visible",
    "items": [
        {
            "description": "Item description",
            "hsn": "HSN/SAC code",
            "quantity": 0,
            "unit": "Unit of measure",
            "unitPrice": 0.00,
            "amount": 0.00
        }
    ],
    "subtotal": 0.00,
    "cgst": 0.00,
    "sgst": 0.00,
    "igst": 0.00,
    "totalAmount": 0.00,
    "amountInWords": "Amount in words if visible",
    "bankDetails": "Bank account details if visible",
    "notes": "Any additional notes"
}

Return ONLY the JSON object, no markdown or explanation. If a field is not visible, use null.`;

        const mimeType = this.getMimeType(filePath);
        const imagePart = this.fileToGenerativePart(filePath, mimeType);

        try {
            const result = await this.model.generateContent([prompt, imagePart]);
            const response = await result.response;
            const text = response.text();
            
            // Clean up response - remove markdown code blocks if present
            let jsonStr = text.trim();
            if (jsonStr.startsWith('```json')) {
                jsonStr = jsonStr.replace(/^```json\n?/, '').replace(/\n?```$/, '');
            } else if (jsonStr.startsWith('```')) {
                jsonStr = jsonStr.replace(/^```\n?/, '').replace(/\n?```$/, '');
            }

            return JSON.parse(jsonStr);
        } catch (error) {
            console.error('Gemini extraction error:', error);
            throw new Error(`Failed to extract invoice data: ${error.message}`);
        }
    }

    /**
     * Extract purchase order data from document image
     */
    async extractPurchaseOrderData(filePath) {
        if (!this.model) {
            throw new Error('Gemini AI not configured. Please set GEMINI_API_KEY.');
        }

        const prompt = `Analyze this purchase order document and extract the following information in JSON format:
{
    "poNumber": "PO number",
    "poDate": "PO date in YYYY-MM-DD format",
    "deliveryDate": "Expected delivery date in YYYY-MM-DD format",
    "vendorName": "Vendor/Supplier name",
    "vendorAddress": "Vendor address",
    "vendorGstin": "Vendor GSTIN",
    "shipToAddress": "Shipping address",
    "items": [
        {
            "description": "Item description",
            "hsn": "HSN code",
            "quantity": 0,
            "unit": "Unit of measure",
            "unitPrice": 0.00,
            "amount": 0.00
        }
    ],
    "subtotal": 0.00,
    "cgst": 0.00,
    "sgst": 0.00,
    "igst": 0.00,
    "totalAmount": 0.00,
    "paymentTerms": "Payment terms",
    "notes": "Additional notes or terms"
}

Return ONLY the JSON object, no markdown or explanation. If a field is not visible, use null.`;

        const mimeType = this.getMimeType(filePath);
        const imagePart = this.fileToGenerativePart(filePath, mimeType);

        try {
            const result = await this.model.generateContent([prompt, imagePart]);
            const response = await result.response;
            const text = response.text();
            
            let jsonStr = text.trim();
            if (jsonStr.startsWith('```json')) {
                jsonStr = jsonStr.replace(/^```json\n?/, '').replace(/\n?```$/, '');
            } else if (jsonStr.startsWith('```')) {
                jsonStr = jsonStr.replace(/^```\n?/, '').replace(/\n?```$/, '');
            }

            return JSON.parse(jsonStr);
        } catch (error) {
            console.error('Gemini extraction error:', error);
            throw new Error(`Failed to extract PO data: ${error.message}`);
        }
    }

    /**
     * Extract delivery challan data from document image
     */
    async extractChallanData(filePath) {
        if (!this.model) {
            throw new Error('Gemini AI not configured. Please set GEMINI_API_KEY.');
        }

        const prompt = `Analyze this delivery challan document and extract the following information in JSON format:
{
    "challanNumber": "Challan number",
    "challanDate": "Challan date in YYYY-MM-DD format",
    "challanType": "Type (supply/job work/return etc)",
    "consignorName": "Sender name",
    "consignorAddress": "Sender address",
    "consigneeName": "Receiver name",
    "consigneeAddress": "Receiver address",
    "vehicleNumber": "Vehicle number",
    "transporterName": "Transporter name",
    "items": [
        {
            "description": "Item description",
            "hsn": "HSN code",
            "quantity": 0,
            "unit": "Unit of measure"
        }
    ],
    "notes": "Additional notes"
}

Return ONLY the JSON object, no markdown or explanation. If a field is not visible, use null.`;

        const mimeType = this.getMimeType(filePath);
        const imagePart = this.fileToGenerativePart(filePath, mimeType);

        try {
            const result = await this.model.generateContent([prompt, imagePart]);
            const response = await result.response;
            const text = response.text();
            
            let jsonStr = text.trim();
            if (jsonStr.startsWith('```json')) {
                jsonStr = jsonStr.replace(/^```json\n?/, '').replace(/\n?```$/, '');
            } else if (jsonStr.startsWith('```')) {
                jsonStr = jsonStr.replace(/^```\n?/, '').replace(/\n?```$/, '');
            }

            return JSON.parse(jsonStr);
        } catch (error) {
            console.error('Gemini extraction error:', error);
            throw new Error(`Failed to extract challan data: ${error.message}`);
        }
    }

    /**
     * Generic document extraction based on type
     */
    async extractDocumentData(filePath, documentType) {
        switch (documentType) {
            case 'invoice':
                return this.extractInvoiceData(filePath);
            case 'purchase_order':
                return this.extractPurchaseOrderData(filePath);
            case 'challan':
                return this.extractChallanData(filePath);
            default:
                throw new Error(`Unsupported document type: ${documentType}`);
        }
    }
}

module.exports = new GeminiService();
