"use strict";
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EstimateService = void 0;
const prisma_1 = require("../config/prisma");
const client_1 = require("@prisma/client");
const estimate_status_service_1 = require("./estimate-status.service");
const bad_request_error_1 = require("../errors/bad-request-error");
const pdfService_1 = require("./pdfService");
const email_service_1 = require("./email.service");
const defaultInclude = {
    client: true,
    company: true,
    jobs: true,
    items: {
        include: {
            pricebookItem: true
        }
    }
};
class EstimateService {
    static async create(data) {
        const { items, clientId, companyId } = data, rest = __rest(data, ["items", "clientId", "companyId"]);
        // Calculate total including tax
        const total = items.reduce((sum, item) => {
            const itemTotal = item.price * item.quantity;
            const taxAmount = ((item.tax || 0) * itemTotal) / 100;
            return sum + itemTotal + taxAmount;
        }, 0); // Create estimate with nested items
        const createData = Object.assign(Object.assign({}, rest), { total, client: { connect: { id: clientId } }, company: { connect: { id: companyId } } });
        // Add items relationship
        createData.items = {
            create: items.map(item => (Object.assign({ name: item.name, description: item.description, quantity: item.quantity, price: item.price, tax: item.tax || 0 }, (item.pricebookItemId ? {
                pricebookItem: { connect: { id: item.pricebookItemId } }
            } : {}))))
        };
        return await prisma_1.prisma.estimate.create({
            data: createData,
            include: defaultInclude
        });
    }
    static async findAll(companyId) {
        return prisma_1.prisma.estimate.findMany({
            where: { companyId },
            include: defaultInclude,
            orderBy: { id: 'desc' }
        });
    }
    static async findById(id, companyId) {
        return prisma_1.prisma.estimate.findFirst({
            where: { id, companyId },
            include: defaultInclude
        });
    }
    static async update(id, companyId, data) {
        const estimate = await this.findById(id, companyId);
        if (!estimate) {
            throw new bad_request_error_1.BadRequestError('Estimate not found');
        }
        const { items, clientId } = data, rest = __rest(data, ["items", "clientId"]);
        if (items) {
            // Calculate new total
            const total = items.reduce((sum, item) => {
                const itemTotal = item.price * item.quantity;
                const taxAmount = ((item.tax || 0) * itemTotal) / 100;
                return sum + itemTotal + taxAmount;
            }, 0);
            // Prepare update data
            const updateData = Object.assign(Object.assign(Object.assign({}, rest), { total }), (clientId ? { client: { connect: { id: clientId } } } : {})); // Add items relationship
            updateData.items = {
                deleteMany: {},
                create: items.map(item => (Object.assign({ name: item.name, description: item.description, quantity: item.quantity, price: item.price, tax: item.tax || 0 }, (item.pricebookItemId ? {
                    pricebookItem: { connect: { id: item.pricebookItemId } }
                } : {}))))
            };
            return prisma_1.prisma.estimate.update({
                where: { id },
                data: updateData,
                include: defaultInclude
            });
        }
        // If no items to update, just update the estimate
        return prisma_1.prisma.estimate.update({
            where: { id },
            data: Object.assign(Object.assign({}, rest), (clientId ? { client: { connect: { id: clientId } } } : {})),
            include: defaultInclude
        });
    }
    static async updateStatus(id, companyId, newStatus) {
        const estimate = await this.findById(id, companyId);
        if (!estimate) {
            throw new bad_request_error_1.BadRequestError('Estimate not found');
        }
        // Validate status transition
        estimate_status_service_1.EstimateStatusValidator.validateTransition(estimate.status, newStatus);
        return prisma_1.prisma.estimate.update({
            where: { id },
            data: { status: newStatus },
            include: defaultInclude
        });
    }
    static async delete(id, companyId) {
        const estimate = await this.findById(id, companyId);
        if (!estimate) {
            throw new bad_request_error_1.BadRequestError('Estimate not found');
        }
        // Items will be cascade deleted due to the schema relation
        await prisma_1.prisma.estimate.delete({
            where: { id }
        });
    }
    static async convertToJob(id, companyId) {
        const estimate = await this.findById(id, companyId);
        if (!estimate) {
            throw new bad_request_error_1.BadRequestError('Estimate not found');
        }
        if (estimate.status !== client_1.EstimateStatus.Approved) {
            throw new bad_request_error_1.BadRequestError('Only approved estimates can be converted to jobs');
        } // Get estimate items to transfer to job
        const estimateItems = estimate.items || [];
        // Generate the next job number for this company
        const lastJob = await prisma_1.prisma.job.findFirst({
            where: { companyId: estimate.companyId },
            orderBy: { jobNumber: 'desc' },
            select: { jobNumber: true }
        });
        const nextJobNumber = ((lastJob === null || lastJob === void 0 ? void 0 : lastJob.jobNumber) || 0) + 1;
        // Begin a transaction to ensure all operations succeed or fail together
        const [job, updatedEstimate] = await prisma_1.prisma.$transaction([
            prisma_1.prisma.job.create({
                data: {
                    title: estimate.title,
                    description: estimate.description,
                    status: 'Submitted',
                    jobNumber: nextJobNumber,
                    client: { connect: { id: estimate.clientId } },
                    company: { connect: { id: estimate.companyId } },
                    estimate: { connect: { id: estimate.id } }
                }
            }),
            prisma_1.prisma.estimate.update({
                where: { id },
                data: { status: client_1.EstimateStatus.Won },
                include: defaultInclude
            })
        ]);
        // Create job items from estimate items
        if (estimateItems.length > 0) {
            await Promise.all(estimateItems.map(item => {
                return prisma_1.prisma.jobItem.create({
                    data: {
                        name: item.name,
                        description: item.description || undefined,
                        quantity: item.quantity,
                        price: item.price,
                        jobId: job.id,
                        pricebookItemId: item.pricebookItemId || undefined,
                        isTaxable: item.tax > 0,
                        total: item.price * item.quantity * (1 + (item.tax / 100)),
                        netTotal: item.price * item.quantity
                    }
                });
            }));
            // Update job totals
            const jobItemService = new (require('./jobItem.service').JobItemService)();
            await jobItemService.updateJobTotals(job.id);
        }
        return {
            estimate: updatedEstimate,
            jobId: job.id
        };
    }
    static async getAvailablePricebookItems(companyId) {
        return prisma_1.prisma.pricebookItem.findMany({
            where: { companyId },
            orderBy: { name: 'asc' }
        });
    }
    static async generatePDF(id, companyId) {
        // First check if estimate exists and belongs to company
        const estimate = await this.findById(id, companyId);
        if (!estimate) {
            throw new bad_request_error_1.BadRequestError('Estimate not found');
        }
        const pdfService = new pdfService_1.PDFService();
        return pdfService.generateEstimatePDF(id);
    }
    static async sendEmail(id, companyId, emailData) {
        // First check if estimate exists and belongs to company
        const estimate = await this.findById(id, companyId);
        if (!estimate) {
            throw new bad_request_error_1.BadRequestError('Estimate not found');
        }
        // Create email HTML content
        const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h1 style="color: #333; margin-bottom: 5px;">Estimate #${estimate.id}</h1>
          <p style="color: #666; margin-top: 0;">${estimate.company.name}</p>
        </div>
        
        ${emailData.message.replace(/\n/g, '<br>')}
        
        <div style="margin: 30px 0;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr style="border-bottom: 2px solid #eee;">
              <th style="text-align: left; padding: 10px 0;">Item</th>
              <th style="text-align: right; padding: 10px 0;">Amount</th>
            </tr>
            
            ${estimate.items.map(item => `
              <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 10px 0;">${item.name}</td>
                <td style="text-align: right; padding: 10px 0;">$${(item.quantity * item.price * (1 + (item.tax / 100))).toFixed(2)}</td>
              </tr>
            `).join('')}
            
            <tr style="font-weight: bold;">
              <td style="padding: 10px 0;"><strong>Total</strong></td>
              <td style="text-align: right; padding: 10px 0;">$${estimate.total.toFixed(2)}</td>
            </tr>
          </table>
        </div>
        
        <div style="border-top: 1px solid #eee; padding-top: 20px; margin-top: 30px; text-align: center; color: #666; font-size: 12px;">
          <p>This estimate is valid until ${estimate.validUntil ? new Date(estimate.validUntil).toLocaleDateString() : 'further notice'}.</p>
          <p>Thank you for considering our services!</p>
          <p>${estimate.company.name} | ${estimate.company.email || ''} | ${estimate.company.phone || ''}</p>
        </div>
      </div>
    `;
        const emailService = new email_service_1.EmailService();
        let attachments = [];
        // Generate PDF if requested
        if (emailData.attachPdf) {
            const pdfPath = await this.generatePDF(id, companyId);
            attachments.push({
                filename: `estimate-${estimate.id}.pdf`,
                path: pdfPath,
                contentType: 'application/pdf'
            });
        }
        // Prepare recipients
        const to = emailData.to;
        const cc = emailData.cc ? emailData.cc.split(',').map(email => email.trim()) : undefined;
        // Create BCC list
        const bccList = emailData.bcc ? emailData.bcc.split(',').map(email => email.trim()) : [];
        if (emailData.sendCopy && estimate.company.email) {
            bccList.push(estimate.company.email);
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
    }
}
exports.EstimateService = EstimateService;
