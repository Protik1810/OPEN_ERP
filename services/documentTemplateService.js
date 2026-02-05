/**
 * Document Template Service
 * Professional templates for PO, PI, Invoice, Challan, Payment Advice
 */

const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

class DocumentTemplateService {
    constructor() {
        this.tempDir = path.join(__dirname, '../public/temp');
        if (!fs.existsSync(this.tempDir)) {
            fs.mkdirSync(this.tempDir, { recursive: true });
        }
    }

    // Common header for all documents
    drawHeader(doc, companyInfo, documentType, documentNumber, date) {
        // Company Logo placeholder
        doc.rect(50, 50, 80, 40).stroke();
        doc.fontSize(8).text('LOGO', 75, 65);

        // Company Details
        doc.fontSize(16).font('Helvetica-Bold').text(companyInfo.name || 'OPEN ERP', 150, 50);
        doc.fontSize(9).font('Helvetica')
            .text(companyInfo.address || 'Your Company Address', 150, 70)
            .text(`GSTIN: ${companyInfo.gstin || 'XX XXXXX XXXXX X XXX'}`, 150, 82)
            .text(`Phone: ${companyInfo.phone || 'XXXX XXXX XX'} | Email: ${companyInfo.email || 'info@company.com'}`, 150, 94);

        // Document Title
        doc.fontSize(14).font('Helvetica-Bold').text(documentType, 450, 50, { align: 'right' });
        
        // Document Info Box
        doc.rect(400, 70, 150, 40).stroke();
        doc.fontSize(9).font('Helvetica')
            .text(`No: ${documentNumber}`, 410, 78)
            .text(`Date: ${date}`, 410, 92);

        doc.moveTo(50, 115).lineTo(550, 115).stroke();
        doc.moveDown(2);
    }

    // Party Details Section
    drawPartyDetails(doc, partyType, party, startY) {
        doc.rect(50, startY, 240, 80).stroke();
        doc.fontSize(10).font('Helvetica-Bold').text(partyType, 55, startY + 5);
        doc.fontSize(9).font('Helvetica')
            .text(party.name || '-', 55, startY + 20)
            .text(party.address || '-', 55, startY + 35, { width: 220 })
            .text(`GSTIN: ${party.gstin || '-'}`, 55, startY + 60);
    }

    // Items Table
    drawItemsTable(doc, items, startY) {
        const headers = ['#', 'Description', 'HSN', 'Qty', 'Rate', 'Amount'];
        const colWidths = [30, 200, 60, 50, 55, 55];
        let x = 50;

        // Header
        doc.rect(50, startY, 500, 20).fillAndStroke('#f0f0f0', '#000');
        doc.fillColor('#000').fontSize(9).font('Helvetica-Bold');
        headers.forEach((h, i) => {
            doc.text(h, x + 5, startY + 5, { width: colWidths[i] });
            x += colWidths[i];
        });

        // Rows
        let y = startY + 20;
        doc.font('Helvetica').fontSize(8);
        items.forEach((item, idx) => {
            x = 50;
            doc.rect(50, y, 500, 18).stroke();
            doc.text(idx + 1, x + 5, y + 4, { width: colWidths[0] }); x += colWidths[0];
            doc.text(item.description || item.name, x + 5, y + 4, { width: colWidths[1] }); x += colWidths[1];
            doc.text(item.hsn || '-', x + 5, y + 4, { width: colWidths[2] }); x += colWidths[2];
            doc.text(item.quantity || 0, x + 5, y + 4, { width: colWidths[3] }); x += colWidths[3];
            doc.text(item.rate || item.unitPrice || 0, x + 5, y + 4, { width: colWidths[4] }); x += colWidths[4];
            doc.text(item.amount || item.totalAmount || 0, x + 5, y + 4, { width: colWidths[5] });
            y += 18;
        });

        return y;
    }

    // Totals Section
    drawTotals(doc, totals, startY) {
        const labelX = 380;
        const valueX = 480;
        doc.fontSize(9);

        doc.text('Subtotal:', labelX, startY);
        doc.text(`₹ ${totals.subtotal || 0}`, valueX, startY, { align: 'right', width: 70 });

        if (totals.cgst) {
            doc.text('CGST:', labelX, startY + 15);
            doc.text(`₹ ${totals.cgst}`, valueX, startY + 15, { align: 'right', width: 70 });
        }
        if (totals.sgst) {
            doc.text('SGST:', labelX, startY + 30);
            doc.text(`₹ ${totals.sgst}`, valueX, startY + 30, { align: 'right', width: 70 });
        }
        if (totals.igst) {
            doc.text('IGST:', labelX, startY + 30);
            doc.text(`₹ ${totals.igst}`, valueX, startY + 30, { align: 'right', width: 70 });
        }

        doc.moveTo(380, startY + 50).lineTo(550, startY + 50).stroke();
        doc.font('Helvetica-Bold').fontSize(11);
        doc.text('Grand Total:', labelX, startY + 55);
        doc.text(`₹ ${totals.grandTotal || 0}`, valueX, startY + 55, { align: 'right', width: 70 });

        return startY + 75;
    }

    // Footer with signatures
    drawFooter(doc, pageHeight) {
        const y = pageHeight - 100;
        doc.fontSize(8).font('Helvetica');
        
        // Terms
        doc.text('Terms & Conditions:', 50, y);
        doc.text('1. Goods once sold will not be taken back.', 50, y + 12);
        doc.text('2. Subject to jurisdiction of local courts.', 50, y + 24);

        // Signature area
        doc.rect(400, y, 150, 50).stroke();
        doc.text('Authorized Signatory', 440, y + 55);

        // E-invoicing/E-Way Bill notice
        doc.fontSize(7).fillColor('#666');
        doc.text('For e-Invoice: https://einvoice1.gst.gov.in', 50, pageHeight - 30);
        doc.text('For e-Way Bill: https://ewaybillgst.gov.in', 250, pageHeight - 30);
        doc.text('Generated by OPEN ERP', 450, pageHeight - 30);
    }

    // Generate Purchase Order PDF
    async generatePurchaseOrder(po, vendor, company, items) {
        const filename = `PO-${po.poNumber}.pdf`;
        const filepath = path.join(this.tempDir, filename);

        const doc = new PDFDocument({ margin: 50, size: 'A4' });
        const stream = fs.createWriteStream(filepath);
        doc.pipe(stream);

        this.drawHeader(doc, company, 'PURCHASE ORDER', po.poNumber, po.orderDate);
        
        this.drawPartyDetails(doc, 'Vendor Details:', vendor, 130);
        this.drawPartyDetails(doc, 'Ship To:', company, 130);
        
        let y = this.drawItemsTable(doc, items, 230);
        y = this.drawTotals(doc, {
            subtotal: po.subtotal || po.totalAmount,
            cgst: po.cgst,
            sgst: po.sgst,
            grandTotal: po.totalAmount
        }, y + 10);

        this.drawFooter(doc, doc.page.height);
        doc.end();

        return new Promise(resolve => stream.on('finish', () => resolve({ filename, filepath })));
    }

    // Generate Proforma Invoice PDF
    async generateProformaInvoice(pi, customer, company, items) {
        const filename = `PI-${pi.piNumber}.pdf`;
        const filepath = path.join(this.tempDir, filename);

        const doc = new PDFDocument({ margin: 50, size: 'A4' });
        const stream = fs.createWriteStream(filepath);
        doc.pipe(stream);

        this.drawHeader(doc, company, 'PROFORMA INVOICE', pi.piNumber, pi.date);
        
        this.drawPartyDetails(doc, 'Bill To:', customer, 130);
        this.drawPartyDetails(doc, 'Ship To:', customer, 130);
        
        let y = this.drawItemsTable(doc, items, 230);
        y = this.drawTotals(doc, {
            subtotal: pi.subtotal,
            cgst: pi.cgst,
            sgst: pi.sgst,
            grandTotal: pi.totalAmount
        }, y + 10);

        // Validity note
        doc.fontSize(9).text('This proforma is valid for 15 days from the date of issue.', 50, y + 20);

        this.drawFooter(doc, doc.page.height);
        doc.end();

        return new Promise(resolve => stream.on('finish', () => resolve({ filename, filepath })));
    }

    // Generate Tax Invoice PDF
    async generateTaxInvoice(invoice, customer, company, items) {
        const filename = `INV-${invoice.invoiceNumber}.pdf`;
        const filepath = path.join(this.tempDir, filename);

        const doc = new PDFDocument({ margin: 50, size: 'A4' });
        const stream = fs.createWriteStream(filepath);
        doc.pipe(stream);

        this.drawHeader(doc, company, 'TAX INVOICE', invoice.invoiceNumber, invoice.invoiceDate);
        
        this.drawPartyDetails(doc, 'Bill To:', customer, 130);
        
        // Ship To (same box, right side)
        doc.rect(310, 130, 240, 80).stroke();
        doc.fontSize(10).font('Helvetica-Bold').text('Ship To:', 315, 135);
        doc.fontSize(9).font('Helvetica')
            .text(customer.shippingName || customer.name, 315, 150)
            .text(customer.shippingAddress || customer.address || '-', 315, 165, { width: 220 });

        let y = this.drawItemsTable(doc, items, 230);
        y = this.drawTotals(doc, {
            subtotal: invoice.subtotalAmount || invoice.subtotal,
            cgst: invoice.cgst,
            sgst: invoice.sgst,
            igst: invoice.igst,
            grandTotal: invoice.totalAmount
        }, y + 10);

        // Amount in words
        doc.fontSize(9).text(`Amount in Words: ${this.numberToWords(invoice.totalAmount)}`, 50, y + 20);

        // Bank details
        doc.fontSize(8).text('Bank Details:', 50, y + 40);
        doc.text(`Bank: ${company.bankName || 'Your Bank'} | A/C: ${company.accountNo || 'XXXXXXXXXXXX'} | IFSC: ${company.ifsc || 'XXXXXXX'}`, 50, y + 52);

        this.drawFooter(doc, doc.page.height);
        doc.end();

        return new Promise(resolve => stream.on('finish', () => resolve({ filename, filepath })));
    }

    // Generate Delivery Challan PDF
    async generateChallan(challan, customer, company, items) {
        const filename = `DC-${challan.challanNumber}.pdf`;
        const filepath = path.join(this.tempDir, filename);

        const doc = new PDFDocument({ margin: 50, size: 'A4' });
        const stream = fs.createWriteStream(filepath);
        doc.pipe(stream);

        this.drawHeader(doc, company, 'DELIVERY CHALLAN', challan.challanNumber, challan.date);
        
        // Challan type
        doc.fontSize(10).text(`Type: ${challan.type || 'Supply'}`, 50, 120);
        doc.text(`Vehicle No: ${challan.vehicleNo || '-'}`, 250, 120);
        doc.text(`Transport: ${challan.transporterName || '-'}`, 400, 120);

        this.drawPartyDetails(doc, 'Consignee:', customer, 140);
        
        // Simplified items table for challan (no rates)
        const headers = ['#', 'Description', 'HSN', 'Quantity', 'Unit'];
        const colWidths = [30, 250, 80, 70, 70];
        let x = 50;
        let y = 240;

        doc.rect(50, y, 500, 20).fillAndStroke('#f0f0f0', '#000');
        doc.fillColor('#000').fontSize(9).font('Helvetica-Bold');
        headers.forEach((h, i) => {
            doc.text(h, x + 5, y + 5, { width: colWidths[i] });
            x += colWidths[i];
        });

        y += 20;
        doc.font('Helvetica').fontSize(8);
        items.forEach((item, idx) => {
            x = 50;
            doc.rect(50, y, 500, 18).stroke();
            doc.text(idx + 1, x + 5, y + 4); x += colWidths[0];
            doc.text(item.description || item.name, x + 5, y + 4, { width: colWidths[1] }); x += colWidths[1];
            doc.text(item.hsn || '-', x + 5, y + 4); x += colWidths[2];
            doc.text(item.quantity || 0, x + 5, y + 4); x += colWidths[3];
            doc.text(item.unit || 'Nos', x + 5, y + 4);
            y += 18;
        });

        // Receiver acknowledgement
        doc.rect(50, y + 30, 250, 60).stroke();
        doc.fontSize(9).text('Received the above goods in good condition', 55, y + 35);
        doc.text('Receiver Signature: ________________', 55, y + 70);
        doc.text('Date: ________________', 55, y + 82);

        this.drawFooter(doc, doc.page.height);
        doc.end();

        return new Promise(resolve => stream.on('finish', () => resolve({ filename, filepath })));
    }

    // Generate Payment Advice PDF
    async generatePaymentAdvice(payment, vendor, company) {
        const filename = `PA-${payment.paymentNumber}.pdf`;
        const filepath = path.join(this.tempDir, filename);

        const doc = new PDFDocument({ margin: 50, size: 'A4' });
        const stream = fs.createWriteStream(filepath);
        doc.pipe(stream);

        this.drawHeader(doc, company, 'PAYMENT ADVICE', payment.paymentNumber, payment.date);
        
        this.drawPartyDetails(doc, 'Payee Details:', vendor, 130);

        // Payment details
        let y = 230;
        doc.fontSize(10).font('Helvetica-Bold').text('Payment Details', 50, y);
        y += 20;

        const details = [
            ['Payment Mode:', payment.mode || 'Bank Transfer'],
            ['Reference No:', payment.referenceNo || '-'],
            ['Bank:', payment.bank || '-'],
            ['Payment Date:', payment.date],
            ['Amount:', `₹ ${payment.amount}`]
        ];

        details.forEach(([label, value]) => {
            doc.fontSize(9).font('Helvetica-Bold').text(label, 50, y, { width: 150 });
            doc.font('Helvetica').text(value, 200, y);
            y += 18;
        });

        // Invoice breakdown
        if (payment.invoices && payment.invoices.length) {
            y += 20;
            doc.fontSize(10).font('Helvetica-Bold').text('Invoices Covered:', 50, y);
            y += 15;

            doc.rect(50, y, 400, 20).fillAndStroke('#f0f0f0', '#000');
            doc.fillColor('#000').fontSize(9);
            doc.text('Invoice No', 55, y + 5);
            doc.text('Date', 180, y + 5);
            doc.text('Amount', 300, y + 5);
            y += 20;

            payment.invoices.forEach(inv => {
                doc.rect(50, y, 400, 18).stroke();
                doc.text(inv.number, 55, y + 4);
                doc.text(inv.date, 180, y + 4);
                doc.text(`₹ ${inv.amount}`, 300, y + 4);
                y += 18;
            });
        }

        // Total
        y += 20;
        doc.fontSize(12).font('Helvetica-Bold');
        doc.text('Total Payment Amount:', 50, y);
        doc.text(`₹ ${payment.amount}`, 300, y);

        this.drawFooter(doc, doc.page.height);
        doc.end();

        return new Promise(resolve => stream.on('finish', () => resolve({ filename, filepath })));
    }

    // Helper: Number to words (simplified)
    numberToWords(num) {
        if (!num) return 'Zero Only';
        const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
            'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
        const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

        const numStr = Math.floor(num).toString();
        if (numStr.length > 9) return 'Amount too large';
        
        // Simplified - just return description for demo
        return `Rupees ${Math.floor(num).toLocaleString('en-IN')} Only`;
    }
}

module.exports = new DocumentTemplateService();
