"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PDFService = void 0;
const pdfkit_1 = __importDefault(require("pdfkit"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const client_1 = require("@prisma/client");
const not_found_error_1 = require("../errors/not-found-error");
const prisma = new client_1.PrismaClient();
/**
 * Service to generate PDF documents
 */
class PDFService {
    /**
     * Generate a PDF invoice document
     */
    async generateInvoicePDF(invoiceId) {
        var _a;
        // Get invoice with all needed data
        const invoice = await prisma.invoice.findUnique({
            where: { id: invoiceId },
            include: {
                client: true,
                job: true,
                company: true,
                items: {
                    include: {
                        taxRate: true,
                    }
                },
                payments: true,
                template: true,
            }
        });
        if (!invoice) {
            throw new not_found_error_1.NotFoundError('Invoice not found');
        }
        // Create the PDF
        const doc = new pdfkit_1.default({ margin: 50 });
        // Create a unique filename
        const timestamp = new Date().getTime();
        const uploadsDir = path_1.default.join(__dirname, '../../uploads');
        if (!fs_1.default.existsSync(uploadsDir)) {
            fs_1.default.mkdirSync(uploadsDir, { recursive: true });
        }
        const fileName = `invoice-${invoice.id}-${timestamp}.pdf`;
        const filePath = path_1.default.join(uploadsDir, fileName);
        // Pipe the PDF to a file
        const stream = fs_1.default.createWriteStream(filePath);
        doc.pipe(stream);
        // Use the template if available, otherwise use default styling
        this.applyTemplate(doc, invoice);
        // Add the invoice content
        this.addInvoiceHeader(doc, invoice);
        this.addClientInfo(doc, invoice);
        this.addInvoiceDetails(doc, invoice);
        this.addLineItems(doc, invoice);
        this.addTotals(doc, invoice);
        if (invoice.payments && invoice.payments.length > 0) {
            this.addPaymentHistory(doc, invoice);
        }
        if ((_a = invoice.template) === null || _a === void 0 ? void 0 : _a.termsAndConditions) {
            this.addTermsAndConditions(doc, invoice.template.termsAndConditions);
        }
        // Finalize the PDF
        doc.end();
        // Wait for the write to finish
        return new Promise((resolve, reject) => {
            stream.on('finish', () => resolve(filePath));
            stream.on('error', reject);
        });
    }
    /**
     * Apply template styling to the PDF
     */
    applyTemplate(doc, invoice) {
        // If no template, use default styling
        if (!invoice.template) {
            doc.font('Helvetica');
            return;
        }
        // Apply template settings from the content JSON
        try {
            const content = invoice.template.content;
            if (content.fontFamily) {
                doc.font(content.fontFamily);
            }
            if (content.primaryColor) {
                // Store primary color for later use in headers, etc.
                doc.primaryColor = content.primaryColor;
            }
            // Apply more template settings as needed
        }
        catch (error) {
            // If template parsing fails, fall back to defaults
            console.error('Error applying invoice template:', error);
            doc.font('Helvetica');
        }
    }
    /**
     * Add the invoice header with company info and logo
     */
    addInvoiceHeader(doc, invoice) {
        const company = invoice.company;
        if (company.logoUrl) {
            try {
                const logoPath = path_1.default.join(__dirname, '../../uploads', path_1.default.basename(company.logoUrl));
                if (fs_1.default.existsSync(logoPath)) {
                    doc.image(logoPath, 50, 45, { width: 100 });
                }
            }
            catch (error) {
                console.error('Error adding logo to invoice:', error);
            }
        }
        // Company information - right aligned
        doc
            .fontSize(10)
            .text(company.name, 400, 50, { align: 'right' })
            .text(company.address || '', 400, 65, { align: 'right' })
            .text(`${company.city || ''}, ${company.state || ''} ${company.zipCode || ''}`, 400, 80, { align: 'right' })
            .text(`Phone: ${company.phone || ''}`, 400, 95, { align: 'right' })
            .text(`Email: ${company.email || ''}`, 400, 110, { align: 'right' });
        // Invoice title
        doc
            .fontSize(24)
            .fillColor(doc.primaryColor || '#333333')
            .text('INVOICE', 50, 150)
            .fontSize(14)
            .fillColor('#333333')
            .text(`Invoice #: ${invoice.invoiceNumber || `INV-${invoice.id}`}`, 50, 180)
            .text(`Date: ${new Date(invoice.issuedAt).toLocaleDateString()}`, 50, 195);
        if (invoice.dueDate) {
            doc.text(`Due Date: ${new Date(invoice.dueDate).toLocaleDateString()}`, 50, 210);
        }
        // Add job reference if available
        if (invoice.job) {
            doc.text(`Job: #${invoice.job.id}${invoice.job.title ? ` - ${invoice.job.title}` : ''}`, 50, 225);
        }
    }
    /**
     * Add client information
     */
    addClientInfo(doc, invoice) {
        const client = invoice.client;
        doc
            .fontSize(14)
            .fillColor(doc.primaryColor || '#333333')
            .text('Bill To:', 50, 270)
            .fontSize(10)
            .fillColor('#333333')
            .text(client.name, 50, 290)
            .text(client.address || '', 50, 305);
        if (client.city || client.state || client.zipCode) {
            doc.text(`${client.city || ''}, ${client.state || ''} ${client.zipCode || ''}`, 50, 320);
        }
        if (client.phone) {
            doc.text(`Phone: ${client.phone}`, 50, 335);
        }
        if (client.email) {
            doc.text(`Email: ${client.email}`, 50, 350);
        }
    }
    /**
     * Add additional invoice details
     */
    addInvoiceDetails(doc, invoice) {
        // Add invoice status
        doc
            .fontSize(14)
            .fillColor(doc.primaryColor || '#333333')
            .text('Status:', 350, 270)
            .fontSize(12)
            .fillColor('#333333')
            .text(invoice.status, 400, 270);
        // Add balance
        doc
            .fontSize(14)
            .fillColor(doc.primaryColor || '#333333')
            .text('Balance Due:', 350, 290)
            .fontSize(16)
            .fillColor('#333333')
            .text(`$${invoice.balance.toFixed(2)}`, 400, 290);
    }
    /**
     * Add line items table
     */
    addLineItems(doc, invoice) {
        // Start position after customer info
        const startY = 400;
        let y = startY;
        // Table headers
        doc
            .fontSize(10)
            .fillColor(doc.primaryColor || '#333333');
        doc.rect(50, y, 500, 20).fill(doc.primaryColor || '#333333');
        doc
            .fillColor('#FFFFFF')
            .text('Item', 60, y + 5)
            .text('Description', 160, y + 5)
            .text('Qty', 310, y + 5)
            .text('Rate', 360, y + 5)
            .text('Amount', 430, y + 5);
        y += 20;
        // Line items
        doc.fillColor('#333333');
        invoice.items.forEach((item, i) => {
            // If we're close to the end of the page, start a new page
            if (y > 700) {
                doc.addPage();
                y = 50;
            }
            // Alternate row colors for readability
            if (i % 2 !== 0) {
                doc.rect(50, y, 500, 20).fillColor('#F6F6F6').fill();
            }
            doc
                .fillColor('#333333')
                .fontSize(9)
                .text(item.name, 60, y + 5, { width: 90 })
                .text(item.description || '', 160, y + 5, { width: 140 })
                .text(item.quantity.toString(), 310, y + 5)
                .text(`$${item.price.toFixed(2)}`, 360, y + 5)
                .text(`$${(item.quantity * item.price).toFixed(2)}`, 430, y + 5);
            y += 20;
        });
        // Draw a line after the items
        doc
            .strokeColor('#AAAAAA')
            .lineWidth(1)
            .moveTo(50, y)
            .lineTo(550, y)
            .stroke();
    }
    /**
     * Add totals section
     */
    addTotals(doc, invoice) {
        let y = doc.y + 20;
        // If we're close to the end of the page, start a new page
        if (y > 700) {
            doc.addPage();
            y = 50;
        }
        doc
            .fontSize(10)
            .text('Subtotal:', 400, y)
            .text(`$${invoice.subtotal.toFixed(2)}`, 480, y, { align: 'right' });
        y += 15;
        doc
            .text('Tax:', 400, y)
            .text(`$${invoice.tax.toFixed(2)}`, 480, y, { align: 'right' });
        y += 20;
        doc
            .fontSize(12)
            .fillColor(doc.primaryColor || '#333333')
            .text('Total:', 400, y)
            .text(`$${invoice.total.toFixed(2)}`, 480, y, { align: 'right' });
        y += 15;
        // Show payments if any
        if (invoice.payments && invoice.payments.length > 0) {
            const totalPaid = invoice.payments.reduce((sum, payment) => sum + payment.amount, 0);
            doc
                .fontSize(10)
                .fillColor('#333333')
                .text('Amount Paid:', 400, y)
                .text(`$${totalPaid.toFixed(2)}`, 480, y, { align: 'right' });
            y += 20;
            doc
                .fontSize(12)
                .fillColor('#E74C3C')
                .text('Balance Due:', 400, y)
                .text(`$${invoice.balance.toFixed(2)}`, 480, y, { align: 'right' });
        }
    }
    /**
     * Add payment history section
     */
    addPaymentHistory(doc, invoice) {
        let y = doc.y + 40;
        // If we're close to the end of the page, start a new page
        if (y > 650) {
            doc.addPage();
            y = 50;
        }
        doc
            .fontSize(12)
            .fillColor(doc.primaryColor || '#333333')
            .text('Payment History', 50, y);
        y += 20;
        // Table headers
        doc
            .fontSize(10)
            .fillColor(doc.primaryColor || '#333333');
        doc.rect(50, y, 500, 20).fill(doc.primaryColor || '#333333');
        doc
            .fillColor('#FFFFFF')
            .text('Date', 60, y + 5)
            .text('Method', 160, y + 5)
            .text('Status', 260, y + 5)
            .text('Amount', 360, y + 5)
            .text('ID', 460, y + 5);
        y += 20;
        // Payment items
        doc.fillColor('#333333');
        invoice.payments.forEach((payment, i) => {
            // Alternate row colors
            if (i % 2 !== 0) {
                doc.rect(50, y, 500, 20).fillColor('#F6F6F6').fill();
            }
            const paymentDate = new Date(payment.paymentDate).toLocaleDateString();
            doc
                .fillColor('#333333')
                .fontSize(9)
                .text(paymentDate, 60, y + 5)
                .text(payment.paymentMethod, 160, y + 5)
                .text(payment.status, 260, y + 5)
                .text(`$${payment.amount.toFixed(2)}`, 360, y + 5)
                .text(payment.id.toString(), 460, y + 5);
            y += 20;
        });
    }
    /**
     * Add terms and conditions
     */
    addTermsAndConditions(doc, terms) {
        let y = doc.y + 40;
        // If we're close to the end of the page, start a new page
        if (y > 650) {
            doc.addPage();
            y = 50;
        }
        doc
            .fontSize(12)
            .fillColor(doc.primaryColor || '#333333')
            .text('Terms and Conditions', 50, y);
        y += 20;
        doc
            .fontSize(10)
            .fillColor('#333333')
            .text(terms, 50, y, { width: 500 });
    }
    /**
     * Generate a PDF estimate document
     */
    async generateEstimatePDF(estimateId) {
        // Get estimate with all needed data
        const estimate = await prisma.estimate.findUnique({
            where: { id: estimateId },
            include: {
                client: true,
                company: true,
                items: {
                    include: {
                        pricebookItem: true,
                    }
                }
            }
        });
        if (!estimate) {
            throw new Error('Estimate not found');
        }
        // Create the PDF
        const doc = new pdfkit_1.default({ margin: 50 });
        // Create a unique filename
        const timestamp = new Date().getTime();
        const uploadsDir = path_1.default.join(__dirname, '../../uploads');
        if (!fs_1.default.existsSync(uploadsDir)) {
            fs_1.default.mkdirSync(uploadsDir, { recursive: true });
        }
        const fileName = `estimate-${estimate.id}-${timestamp}.pdf`;
        const filePath = path_1.default.join(uploadsDir, fileName);
        // Pipe the PDF to a file
        const stream = fs_1.default.createWriteStream(filePath);
        doc.pipe(stream);
        // Add the estimate content
        this.addEstimateHeader(doc, estimate);
        this.addClientInfo(doc, estimate);
        this.addEstimateDetails(doc, estimate);
        this.addEstimateItems(doc, estimate);
        this.addEstimateTotals(doc, estimate);
        if (estimate.termsAndConditions) {
            this.addTermsAndConditions(doc, estimate.termsAndConditions);
        }
        // Finalize the PDF
        doc.end();
        // Wait for the write to finish
        return new Promise((resolve, reject) => {
            stream.on('finish', () => resolve(filePath));
            stream.on('error', reject);
        });
    }
    /**
     * Add the estimate header with company info and logo
     */
    addEstimateHeader(doc, estimate) {
        const company = estimate.company;
        if (company.logoUrl) {
            try {
                const logoPath = path_1.default.join(__dirname, '../../uploads', path_1.default.basename(company.logoUrl));
                if (fs_1.default.existsSync(logoPath)) {
                    doc.image(logoPath, 50, 45, { width: 100 });
                }
            }
            catch (error) {
                console.error('Error adding logo to estimate:', error);
            }
        }
        // Company information - right aligned
        doc
            .fontSize(10)
            .text(company.name, 400, 50, { align: 'right' })
            .text(company.address || '', 400, 65, { align: 'right' })
            .text(`${company.city || ''}, ${company.state || ''} ${company.zipCode || ''}`, 400, 80, { align: 'right' })
            .text(`Phone: ${company.phone || ''}`, 400, 95, { align: 'right' })
            .text(`Email: ${company.email || ''}`, 400, 110, { align: 'right' });
        // Estimate title
        doc
            .fontSize(24)
            .fillColor('#333333')
            .text('ESTIMATE', 50, 150)
            .fontSize(14)
            .fillColor('#333333')
            .text(`Estimate #: ${estimate.id}`, 50, 180)
            .text(`Date: ${new Date(estimate.createdAt).toLocaleDateString()}`, 50, 195);
        if (estimate.validUntil) {
            doc.text(`Valid Until: ${new Date(estimate.validUntil).toLocaleDateString()}`, 50, 210);
        }
    }
    /**
     * Add estimate details
     */
    addEstimateDetails(doc, estimate) {
        // Add estimate status
        doc
            .fontSize(14)
            .fillColor('#333333')
            .text('Status:', 350, 270)
            .fontSize(12)
            .fillColor('#333333')
            .text(estimate.status, 400, 270);
        // Add total
        doc
            .fontSize(14)
            .fillColor('#333333')
            .text('Total:', 350, 290)
            .fontSize(16)
            .fillColor('#333333')
            .text(`$${estimate.total.toFixed(2)}`, 400, 290);
    }
    /**
     * Add estimate items table
     */
    addEstimateItems(doc, estimate) {
        // Start position after customer info
        const startY = 400;
        let y = startY;
        // Table headers
        doc
            .fontSize(10)
            .fillColor('#333333');
        doc.rect(50, y, 500, 20).fill('#333333');
        doc
            .fillColor('#FFFFFF')
            .text('Item', 60, y + 5)
            .text('Description', 160, y + 5)
            .text('Qty', 310, y + 5)
            .text('Rate', 360, y + 5)
            .text('Amount', 430, y + 5);
        y += 20;
        // Line items
        doc.fillColor('#333333');
        estimate.items.forEach((item, i) => {
            // If we're close to the end of the page, start a new page
            if (y > 700) {
                doc.addPage();
                y = 50;
            }
            // Alternate row colors for readability
            if (i % 2 !== 0) {
                doc.rect(50, y, 500, 20).fillColor('#F6F6F6').fill();
            }
            const itemTotal = item.quantity * item.price * (1 + (item.tax / 100));
            doc
                .fillColor('#333333')
                .fontSize(9)
                .text(item.name, 60, y + 5, { width: 90 })
                .text(item.description || '', 160, y + 5, { width: 140 })
                .text(item.quantity.toString(), 310, y + 5)
                .text(`$${item.price.toFixed(2)}`, 360, y + 5)
                .text(`$${itemTotal.toFixed(2)}`, 430, y + 5);
            y += 20;
        });
        // Draw a line after the items
        doc
            .strokeColor('#AAAAAA')
            .lineWidth(1)
            .moveTo(50, y)
            .lineTo(550, y)
            .stroke();
    }
    /**
     * Add estimate totals section
     */
    addEstimateTotals(doc, estimate) {
        let y = doc.y + 20;
        // If we're close to the end of the page, start a new page
        if (y > 700) {
            doc.addPage();
            y = 50;
        }
        const subtotal = estimate.items.reduce((sum, item) => sum + (item.quantity * item.price), 0);
        const tax = estimate.items.reduce((sum, item) => sum + (item.quantity * item.price * (item.tax / 100)), 0);
        doc
            .fontSize(10)
            .text('Subtotal:', 400, y)
            .text(`$${subtotal.toFixed(2)}`, 480, y, { align: 'right' });
        y += 15;
        doc
            .text('Tax:', 400, y)
            .text(`$${tax.toFixed(2)}`, 480, y, { align: 'right' });
        y += 20;
        doc
            .fontSize(12)
            .fillColor('#333333')
            .text('Total:', 400, y)
            .text(`$${estimate.total.toFixed(2)}`, 480, y, { align: 'right' });
    }
}
exports.PDFService = PDFService;
exports.default = new PDFService();
