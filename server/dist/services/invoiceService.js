"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InvoiceService = void 0;
const client_1 = require("@prisma/client");
const not_found_error_1 = require("../errors/not-found-error");
const email_service_1 = require("./email.service");
const pdfService_1 = require("./pdfService");
const prisma = new client_1.PrismaClient();
/**
 * Service for handling invoice-related operations
 */
class InvoiceService {
    /**
     * Get all invoices for a company
     */
    async getAllInvoices(companyId) {
        return prisma.invoice.findMany({
            where: { companyId },
            include: {
                client: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        phone: true,
                    },
                },
                job: {
                    select: {
                        id: true,
                        title: true,
                    },
                },
                items: true,
                payments: {
                    select: {
                        id: true,
                        amount: true,
                        paymentDate: true,
                        paymentMethod: true,
                        status: true,
                    },
                },
            },
            orderBy: { issuedAt: 'desc' },
        });
    } /**
     * Get a single invoice by ID
     */
    async getInvoiceById(id, companyId) {
        var _a;
        // Defensive: ensure id is a number and not undefined/null
        if (!id || typeof id !== 'number' || isNaN(id)) {
            console.error('[InvoiceService] getInvoiceById: Invalid id', id);
            throw new not_found_error_1.NotFoundError('Invoice not found (invalid id)');
        }
        console.log('[InvoiceService] getInvoiceById:', { id, companyId });
        // Use strict matching for company ID to ensure correct invoice is retrieved
        const invoice = await prisma.invoice.findFirst({
            where: {
                id,
                companyId
            },
            include: {
                client: true,
                job: {
                    include: {
                        jobType: true,
                        user: {
                            select: {
                                id: true,
                                name: true,
                                email: true,
                            },
                        },
                    },
                },
                items: {
                    include: {
                        taxRate: true,
                        pricebookItem: true,
                    },
                },
                payments: {
                    include: {
                        collectedBy: {
                            select: {
                                id: true,
                                name: true,
                            },
                        },
                    },
                },
                template: true,
            },
        });
        console.log('[InvoiceService] getInvoiceById result:', invoice ?
            {
                id: invoice.id,
                invoiceNumber: invoice.invoiceNumber,
                clientId: invoice.clientId,
                clientName: (_a = invoice.client) === null || _a === void 0 ? void 0 : _a.name,
                companyId: invoice.companyId
            } :
            'Invoice not found');
        if (!invoice) {
            throw new not_found_error_1.NotFoundError('Invoice not found');
        }
        // Verify that the invoice belongs to the correct client
        if (invoice.job && invoice.job.clientId !== invoice.clientId) {
            console.error(`[InvoiceService] Client ID mismatch: Invoice client ID (${invoice.clientId}) doesn't match job client ID (${invoice.job.clientId})`);
            // Auto-fix the client ID if there's a mismatch
            await prisma.invoice.update({
                where: { id: invoice.id },
                data: { clientId: invoice.job.clientId }
            });
            // Reload the invoice with the correct client
            return this.getInvoiceById(id, companyId);
        }
        return invoice;
    }
    /**
     * Create a new invoice from job data
     */
    async createInvoiceFromJob(jobId, companyId) {
        // Get the job with its items
        const job = await prisma.job.findFirst({
            where: { id: jobId, companyId },
            include: {
                client: true,
                items: {
                    include: {
                        pricebookItem: true,
                        taxRate: true,
                    },
                },
                taxRate: true,
                invoice: true,
            },
        });
        if (!job) {
            throw new not_found_error_1.NotFoundError('Job not found');
        }
        // Verify client information
        if (!job.clientId || !job.client) {
            throw new Error('Job is missing client information');
        }
        // Check if job already has an invoice
        if (job.invoice) {
            throw new Error('Job already has an invoice');
        }
        // Get default template (if any)
        const defaultTemplate = await prisma.invoiceTemplate.findFirst({
            where: { companyId, isDefault: true },
        });
        // Create invoice with job data
        const invoice = await prisma.invoice.create({
            data: {
                invoiceNumber: `INV-${Date.now().toString(36).toUpperCase()}`,
                subtotal: job.subtotal || 0,
                tax: job.tax || 0,
                total: job.total || 0,
                balance: job.total || 0, // Initially, balance equals total
                clientId: job.clientId,
                companyId,
                jobId: job.id,
                status: client_1.InvoiceStatus.Draft,
                dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // Default due date: 30 days
                templateId: defaultTemplate === null || defaultTemplate === void 0 ? void 0 : defaultTemplate.id,
            },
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
                total: item.total || (item.price * item.quantity),
                invoiceId: invoice.id,
                jobItemId: item.id,
                pricebookItemId: item.pricebookItemId || undefined,
            }));
            await prisma.invoiceItem.createMany({
                data: invoiceItems,
            });
        }
        return invoice;
    } /**
     * Update an invoice
     */
    async updateInvoice(id, companyId, data) {
        const invoice = await prisma.invoice.findFirst({
            where: { id, companyId },
        });
        if (!invoice) {
            throw new not_found_error_1.NotFoundError('Invoice not found');
        }
        // Process date fields to ensure proper formatting for Prisma
        const processedData = Object.assign({}, data);
        // Handle relation fields properly for Prisma
        const updateData = {};
        // Process regular fields (exclude relation fields and items)
        Object.keys(processedData).forEach(key => {
            if (!['clientId', 'jobId', 'templateId', 'items', 'billingAddressType'].includes(key)) {
                updateData[key] = processedData[key];
            }
        });
        // Handle relation fields with Prisma syntax
        if (processedData.clientId !== undefined) {
            if (processedData.clientId === null) {
                updateData.client = { disconnect: true };
            }
            else {
                updateData.client = { connect: { id: processedData.clientId } };
            }
        }
        if (processedData.jobId !== undefined) {
            if (processedData.jobId === null) {
                updateData.job = { disconnect: true };
            }
            else {
                updateData.job = { connect: { id: processedData.jobId } };
            }
        }
        if (processedData.templateId !== undefined) {
            if (processedData.templateId === null) {
                updateData.template = { disconnect: true };
            }
            else {
                updateData.template = { connect: { id: processedData.templateId } };
            }
        }
        // Convert YYYY-MM-DD date strings to ISO-8601 DateTime format
        if (updateData.issuedAt && typeof updateData.issuedAt === 'string') {
            // If it's already a date-only string, convert to ISO DateTime string
            if (/^\d{4}-\d{2}-\d{2}$/.test(updateData.issuedAt)) {
                updateData.issuedAt = new Date(updateData.issuedAt + 'T00:00:00.000Z').toISOString();
            }
            else {
                updateData.issuedAt = new Date(updateData.issuedAt).toISOString();
            }
        }
        if (updateData.dueDate && typeof updateData.dueDate === 'string') {
            // If it's already a date-only string, convert to ISO DateTime string
            if (/^\d{4}-\d{2}-\d{2}$/.test(updateData.dueDate)) {
                updateData.dueDate = new Date(updateData.dueDate + 'T00:00:00.000Z').toISOString();
            }
            else {
                updateData.dueDate = new Date(updateData.dueDate).toISOString();
            }
        }
        // Update the invoice first
        const updatedInvoice = await prisma.invoice.update({
            where: { id },
            data: updateData,
        });
        // Handle items separately if provided
        if (processedData.items && Array.isArray(processedData.items)) {
            // Delete existing items
            await prisma.invoiceItem.deleteMany({
                where: { invoiceId: id }
            });
            // Create new items
            if (processedData.items.length > 0) {
                const invoiceItems = processedData.items.map((item) => ({
                    name: item.name,
                    description: item.description || null,
                    quantity: item.quantity,
                    price: item.price,
                    discount: item.discount || 0,
                    tax: item.tax || 0,
                    taxRateId: item.taxRateId || null,
                    subtotal: item.subtotal,
                    total: item.total,
                    invoiceId: id,
                    pricebookItemId: item.pricebookItemId || null
                }));
                await prisma.invoiceItem.createMany({
                    data: invoiceItems
                });
            }
        }
        return updatedInvoice;
    }
    /**
     * Send invoice email
     */
    async sendInvoiceEmail(id, companyId, emailData) {
        // First check if invoice exists and belongs to company
        const invoice = await prisma.invoice.findFirst({
            where: { id, companyId },
            include: {
                client: true,
                company: true,
                items: true
            }
        });
        if (!invoice) {
            throw new not_found_error_1.NotFoundError('Invoice not found');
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
    /**
     * Mark invoice as sent
     */
    async markAsSent(id, companyId) {
        // First check if invoice exists and belongs to company
        const invoice = await prisma.invoice.findFirst({
            where: { id, companyId }
        });
        if (!invoice) {
            throw new not_found_error_1.NotFoundError('Invoice not found');
        }
        return prisma.invoice.update({
            where: { id },
            data: {
                status: client_1.InvoiceStatus.Sent,
                sentAt: new Date()
            }
        });
    }
    /**
     * Generate PDF for invoice
     */
    async generatePDF(id, companyId) {
        // First check if invoice exists and belongs to company
        const invoice = await prisma.invoice.findFirst({
            where: { id, companyId }
        });
        if (!invoice) {
            throw new not_found_error_1.NotFoundError('Invoice not found');
        }
        const pdfService = new pdfService_1.PDFService();
        return pdfService.generateInvoicePDF(id);
    }
    /**
     * Mark invoice as viewed
     */
    async markAsViewed(id) {
        const invoice = await prisma.invoice.findUnique({
            where: { id },
        });
        if (!invoice) {
            throw new not_found_error_1.NotFoundError('Invoice not found');
        }
        // Only update if not already in a terminal state
        if (invoice.status !== client_1.InvoiceStatus.Paid &&
            invoice.status !== client_1.InvoiceStatus.Cancelled) {
            return prisma.invoice.update({
                where: { id },
                data: {
                    status: client_1.InvoiceStatus.Viewed
                },
            });
        }
        return invoice;
    }
    /**
     * Update invoice balance and status after a payment
     */
    async updateInvoiceAfterPayment(invoiceId, paymentAmount) {
        const invoice = await prisma.invoice.findUnique({
            where: { id: invoiceId },
        });
        if (!invoice) {
            throw new not_found_error_1.NotFoundError('Invoice not found');
        }
        // Calculate new balance
        const newBalance = invoice.balance - paymentAmount;
        let newStatus = invoice.status;
        if (newBalance <= 0) {
            newStatus = client_1.InvoiceStatus.Paid;
        }
        else if (newBalance < invoice.total) {
            newStatus = client_1.InvoiceStatus.PartiallyPaid;
        }
        return prisma.invoice.update({
            where: { id: invoiceId },
            data: {
                balance: newBalance,
                status: newStatus,
                paidAt: newBalance <= 0 ? new Date() : undefined,
            },
        });
    }
    /**
     * Delete an invoice
     */
    async deleteInvoice(id, companyId) {
        const invoice = await prisma.invoice.findFirst({
            where: { id, companyId },
        });
        if (!invoice) {
            throw new not_found_error_1.NotFoundError('Invoice not found');
        }
        // Delete invoice and let cascade delete handle invoice items
        return prisma.invoice.delete({
            where: { id },
        });
    }
    /**
     * Check for overdue invoices and update their status
     */
    async updateOverdueInvoices() {
        const today = new Date();
        // Find invoices that are past due date and not paid or cancelled
        const overdueInvoices = await prisma.invoice.findMany({
            where: {
                dueDate: { lt: today },
                status: {
                    notIn: [client_1.InvoiceStatus.Paid, client_1.InvoiceStatus.Cancelled, client_1.InvoiceStatus.Overdue],
                },
            },
        });
        if (overdueInvoices.length > 0) {
            await prisma.invoice.updateMany({
                where: {
                    id: { in: overdueInvoices.map(inv => inv.id) },
                },
                data: {
                    status: client_1.InvoiceStatus.Overdue,
                },
            });
        }
        return overdueInvoices.length;
    }
}
exports.InvoiceService = InvoiceService;
exports.default = new InvoiceService();
