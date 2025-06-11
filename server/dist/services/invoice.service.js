"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InvoiceService = void 0;
const prisma_1 = require("../config/prisma");
const client_1 = require("@prisma/client");
const email_service_1 = require("./email.service");
const pdfService_1 = require("./pdfService");
const invoice_balance_utils_1 = require("../utils/invoice-balance-utils");
class InvoiceService {
    async create(data) {
        // Generate a unique invoice number if not provided
        if (!data.invoiceNumber) {
            data.invoiceNumber = `INV-${Date.now().toString(36).toUpperCase()}`;
        }
        return prisma_1.prisma.invoice.create({
            data,
            include: {
                client: true,
                job: true,
                items: true
            }
        });
    }
    async findAll(companyId) {
        const invoices = await prisma_1.prisma.invoice.findMany({
            where: { companyId },
            include: {
                client: true,
                job: {
                    include: {
                        payments: true // Include job payments
                    }
                },
                items: true,
                payments: true // Always include direct invoice payments
            },
            orderBy: { issuedAt: 'desc' }
        });
        // Calculate correct balance and status for each invoice
        return invoices.map(invoice => {
            const { balance, status } = (0, invoice_balance_utils_1.calculateInvoiceBalanceAndStatus)(invoice);
            return Object.assign(Object.assign({}, invoice), { balance, status: status });
        });
    }
    async findById(id, companyId) {
        const invoice = await prisma_1.prisma.invoice.findFirst({
            where: {
                id,
                companyId
            },
            include: {
                client: true,
                job: {
                    include: {
                        payments: true // Include job payments
                    }
                },
                items: true,
                payments: true // Always include direct invoice payments
            }
        });
        if (invoice) {
            // Calculate correct balance and status from payment data
            const { balance, status } = (0, invoice_balance_utils_1.calculateInvoiceBalanceAndStatus)(invoice);
            // Return the invoice with correct balance and status
            return Object.assign(Object.assign({}, invoice), { balance, status: status });
        }
        return invoice;
    }
    async createFromJob(jobId, companyId) {
        const job = await prisma_1.prisma.job.findFirst({
            where: {
                id: jobId,
                companyId
            },
            include: {
                items: {
                    include: {
                        pricebookItem: true,
                        taxRate: true
                    }
                },
                client: true,
                taxRate: true,
                invoice: true,
            }
        });
        if (!job) {
            throw new Error('Job not found');
        }
        // Check if job already has an invoice
        if (job.invoice) {
            throw new Error('This job already has an invoice');
        }
        // Get default template if any
        const defaultTemplate = await prisma_1.prisma.invoiceTemplate.findFirst({
            where: { companyId, isDefault: true },
        });
        // Calculate totals from job items
        const subtotal = job.subtotal ||
            job.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const tax = job.tax ||
            job.items.reduce((sum, item) => sum + (item.taxAmount || 0), 0);
        const total = job.total || subtotal + tax;
        // Create the invoice
        const invoice = await prisma_1.prisma.invoice.create({
            data: {
                invoiceNumber: `INV-${Date.now().toString(36).toUpperCase()}`,
                subtotal,
                tax,
                total,
                balance: total, // Initially, balance equals total
                job: { connect: { id: job.id } },
                client: { connect: { id: job.clientId } },
                company: { connect: { id: job.companyId } },
                dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // Default: 30 days
                status: client_1.InvoiceStatus.Draft,
                template: defaultTemplate ? { connect: { id: defaultTemplate.id } } : undefined
            }
        });
        // Create invoice items from job items
        if (job.items && job.items.length > 0) {
            const invoiceItems = job.items.map(item => ({
                name: item.name,
                description: item.description || undefined,
                quantity: item.quantity,
                price: item.price,
                discount: item.discount || 0,
                tax: item.taxAmount || 0,
                taxRateId: item.taxRateId || undefined,
                subtotal: item.netTotal || (item.price * item.quantity),
                total: item.total || (item.price * item.quantity + (item.taxAmount || 0)),
                invoiceId: invoice.id,
                pricebookItemId: item.pricebookItemId || undefined,
            }));
            await prisma_1.prisma.invoiceItem.createMany({
                data: invoiceItems,
            });
        }
        return invoice;
    }
    async update(id, companyId, data, items) {
        // First find the invoice to ensure it exists and belongs to the company
        const invoice = await prisma_1.prisma.invoice.findFirst({
            where: { id, companyId }
        });
        if (!invoice) {
            throw new Error('Invoice not found');
        }
        // For items handling, we'll use separate operations
        if (items) {
            // Delete existing items
            await prisma_1.prisma.invoiceItem.deleteMany({
                where: { invoiceId: id }
            });
            // Create new items
            for (const item of items) {
                const subtotal = item.price * item.quantity;
                await prisma_1.prisma.invoiceItem.create({
                    data: {
                        name: item.name,
                        quantity: item.quantity,
                        price: item.price,
                        subtotal: subtotal,
                        total: subtotal, // In this simple version, total equals subtotal (no tax/discounts)
                        invoice: { connect: { id } }
                    }
                });
            }
        }
        // Update the invoice itself
        return prisma_1.prisma.invoice.update({
            where: { id },
            data,
            include: {
                client: true,
                job: true,
                items: true
            }
        });
    }
    async updatePaymentMethod(id, companyId, method) {
        // First check if invoice exists and belongs to company
        const invoice = await prisma_1.prisma.invoice.findFirst({
            where: { id, companyId }
        });
        if (!invoice) {
            throw new Error('Invoice not found');
        }
        return prisma_1.prisma.invoice.update({
            where: { id },
            data: { method }
        });
    }
    async delete(id, companyId) {
        // First check if invoice exists and belongs to company
        const invoice = await prisma_1.prisma.invoice.findFirst({
            where: { id, companyId }
        });
        if (!invoice) {
            throw new Error('Invoice not found');
        }
        // Delete related invoice items first to avoid foreign key constraints
        await prisma_1.prisma.invoiceItem.deleteMany({
            where: { invoiceId: id }
        });
        return prisma_1.prisma.invoice.delete({
            where: { id }
        });
    }
    async markAsSent(id, companyId) {
        // First check if invoice exists and belongs to company
        const invoice = await prisma_1.prisma.invoice.findFirst({
            where: { id, companyId }
        });
        if (!invoice) {
            throw new Error('Invoice not found');
        }
        return prisma_1.prisma.invoice.update({
            where: { id },
            data: {
                status: client_1.InvoiceStatus.Sent,
                sentAt: new Date()
            }
        });
    }
    async generatePDF(id, companyId) {
        // First check if invoice exists and belongs to company
        const invoice = await prisma_1.prisma.invoice.findFirst({
            where: { id, companyId }
        });
        if (!invoice) {
            throw new Error('Invoice not found');
        }
        const pdfService = new pdfService_1.PDFService();
        return pdfService.generateInvoicePDF(id);
    }
    async sendInvoiceEmail(id, companyId, emailData) {
        // First check if invoice exists and belongs to company
        const invoice = await prisma_1.prisma.invoice.findFirst({
            where: { id, companyId },
            include: {
                client: true,
                company: true,
                items: true
            }
        });
        if (!invoice) {
            throw new Error('Invoice not found');
        }
        // Create email HTML content
        const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h1 style="color: #333; margin-bottom: 5px;">Invoice #${invoice.invoiceNumber}</h1>
          <p style="color: #666; margin-top: 0;">${invoice.company.name}</p>
        </div>
        
        ${emailData.message.replace(/\n/g, '<br>')}
        
        <div style="margin: 30px 0;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr style="border-bottom: 2px solid #eee;">
              <th style="text-align: left; padding: 10px 0;">Item</th>
              <th style="text-align: right; padding: 10px 0;">Amount</th>
            </tr>
            
            ${invoice.items.map(item => `
              <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 10px 0;">${item.name}</td>
                <td style="text-align: right; padding: 10px 0;">$${item.total.toFixed(2)}</td>
              </tr>
            `).join('')}
            
            <tr style="border-bottom: 1px solid #eee;">
              <td style="padding: 10px 0;"><strong>Subtotal</strong></td>
              <td style="text-align: right; padding: 10px 0;">$${invoice.subtotal.toFixed(2)}</td>
            </tr>
            
            <tr style="border-bottom: 1px solid #eee;">
              <td style="padding: 10px 0;"><strong>Tax</strong></td>
              <td style="text-align: right; padding: 10px 0;">$${invoice.tax.toFixed(2)}</td>
            </tr>
            
            <tr style="font-weight: bold;">
              <td style="padding: 10px 0;"><strong>Total</strong></td>
              <td style="text-align: right; padding: 10px 0;">$${invoice.total.toFixed(2)}</td>
            </tr>
          </table>
        </div>
        
        <div style="border-top: 1px solid #eee; padding-top: 20px; margin-top: 30px; text-align: center; color: #666; font-size: 12px;">
          <p>Thank you for your business!</p>
          <p>${invoice.company.name} | ${invoice.company.email || ''} | ${invoice.company.phone || ''}</p>
        </div>
      </div>
    `;
        const emailService = new email_service_1.EmailService();
        let attachments = [];
        // Generate PDF if requested
        if (emailData.attachPdf) {
            const pdfPath = await this.generatePDF(id, companyId);
            attachments.push({
                filename: `invoice-${invoice.invoiceNumber}.pdf`,
                path: pdfPath,
                contentType: 'application/pdf'
            });
        }
        // Prepare recipients
        const to = emailData.to;
        const cc = emailData.cc ? emailData.cc.split(',').map(email => email.trim()) : undefined;
        // Create BCC list
        const bccList = emailData.bcc ? emailData.bcc.split(',').map(email => email.trim()) : [];
        if (emailData.sendCopy && invoice.company.email) {
            bccList.push(invoice.company.email);
        }
        const bcc = bccList.length > 0 ? bccList : undefined;
        // Send email
        await emailService.sendEmail({
            to,
            cc,
            bcc,
            subject: emailData.subject,
            html,
            attachments
        });
        // Mark invoice as sent
        await this.markAsSent(id, companyId);
    }
}
exports.InvoiceService = InvoiceService;
exports.default = new InvoiceService();
