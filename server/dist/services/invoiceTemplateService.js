"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InvoiceTemplateService = void 0;
const client_1 = require("@prisma/client");
const not_found_error_1 = require("../errors/not-found-error");
const prisma = new client_1.PrismaClient();
/**
 * Service to manage invoice templates
 */
class InvoiceTemplateService {
    /**
     * Get all templates for a company
     */
    async getAllTemplates(companyId) {
        return prisma.invoiceTemplate.findMany({
            where: { companyId },
            orderBy: { createdAt: 'desc' },
        });
    }
    /**
     * Get a template by ID
     */
    async getTemplateById(id, companyId) {
        const template = await prisma.invoiceTemplate.findFirst({
            where: { id, companyId },
        });
        if (!template) {
            throw new not_found_error_1.NotFoundError('Template not found');
        }
        return template;
    }
    /**
     * Create a new template
     */
    async createTemplate(companyId, data) {
        // Check if this is the first template and set it as default if so
        const templateCount = await prisma.invoiceTemplate.count({
            where: { companyId }
        });
        const isDefault = templateCount === 0 ? true : data.isDefault || false;
        // If this template is being set as default, unset any other defaults
        if (isDefault) {
            await prisma.invoiceTemplate.updateMany({
                where: { companyId, isDefault: true },
                data: { isDefault: false }
            });
        }
        return prisma.invoiceTemplate.create({
            data: Object.assign(Object.assign({}, data), { isDefault,
                companyId })
        });
    }
    /**
     * Update a template
     */
    async updateTemplate(id, companyId, data) {
        const template = await prisma.invoiceTemplate.findFirst({
            where: { id, companyId },
        });
        if (!template) {
            throw new not_found_error_1.NotFoundError('Template not found');
        }
        // If this template is being set as default, unset any other defaults
        if (data.isDefault) {
            await prisma.invoiceTemplate.updateMany({
                where: { companyId, isDefault: true, id: { not: id } },
                data: { isDefault: false }
            });
        }
        return prisma.invoiceTemplate.update({
            where: { id },
            data,
        });
    }
    /**
     * Delete a template
     */
    async deleteTemplate(id, companyId) {
        const template = await prisma.invoiceTemplate.findFirst({
            where: { id, companyId },
        });
        if (!template) {
            throw new not_found_error_1.NotFoundError('Template not found');
        }
        // Check if this template is used by any invoices
        const invoiceCount = await prisma.invoice.count({
            where: { templateId: id },
        });
        if (invoiceCount > 0) {
            throw new Error('Cannot delete template that is used by invoices');
        }
        // If this was the default template, set another one as default if available
        if (template.isDefault) {
            const anotherTemplate = await prisma.invoiceTemplate.findFirst({
                where: { companyId, id: { not: id } }
            });
            if (anotherTemplate) {
                await prisma.invoiceTemplate.update({
                    where: { id: anotherTemplate.id },
                    data: { isDefault: true }
                });
            }
        }
        return prisma.invoiceTemplate.delete({
            where: { id },
        });
    }
    /**
     * Set a template as the default
     */
    async setDefaultTemplate(id, companyId) {
        const template = await prisma.invoiceTemplate.findFirst({
            where: { id, companyId },
        });
        if (!template) {
            throw new not_found_error_1.NotFoundError('Template not found');
        }
        // Unset any existing defaults
        await prisma.invoiceTemplate.updateMany({
            where: { companyId, isDefault: true },
            data: { isDefault: false }
        });
        // Set this one as default
        return prisma.invoiceTemplate.update({
            where: { id },
            data: { isDefault: true }
        });
    }
    /**
     * Get the default template for a company
     */
    async getDefaultTemplate(companyId) {
        const template = await prisma.invoiceTemplate.findFirst({
            where: { companyId, isDefault: true },
        });
        if (!template) {
            // No default template found, return first one or null
            return prisma.invoiceTemplate.findFirst({
                where: { companyId },
            });
        }
        return template;
    }
}
exports.InvoiceTemplateService = InvoiceTemplateService;
exports.default = new InvoiceTemplateService();
