"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InvoiceTemplateController = void 0;
const prisma_1 = require("../config/prisma");
const zod_1 = require("zod");
const templateSchema = zod_1.z.object({
    name: zod_1.z.string().min(3),
    isDefault: zod_1.z.boolean().optional(),
    content: zod_1.z.record(zod_1.z.any()), // content must be a JSON object
    headerConfig: zod_1.z.record(zod_1.z.any()).optional(),
    footerConfig: zod_1.z.record(zod_1.z.any()).optional(),
    termsAndConditions: zod_1.z.string().optional()
});
class InvoiceTemplateController {
    static async getAll(req, res) {
        try {
            const templates = await prisma_1.prisma.invoiceTemplate.findMany({
                where: { companyId: req.companyId },
                orderBy: { createdAt: 'desc' }
            });
            res.json(templates);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(500).json({ message });
        }
    }
    static async getById(req, res) {
        try {
            const template = await prisma_1.prisma.invoiceTemplate.findFirst({
                where: {
                    id: parseInt(req.params.id),
                    companyId: req.companyId
                }
            });
            if (!template) {
                return res.status(404).json({ message: 'Template not found' });
            }
            res.json(template);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(500).json({ message });
        }
    }
    static async create(req, res) {
        try {
            const validatedData = templateSchema.parse(req.body);
            // Check if this is the first template and set it as default if so
            const templateCount = await prisma_1.prisma.invoiceTemplate.count({
                where: { companyId: req.companyId }
            });
            const isDefault = templateCount === 0 ? true : validatedData.isDefault || false;
            // If this template is being set as default, unset any other defaults
            if (isDefault) {
                await prisma_1.prisma.invoiceTemplate.updateMany({
                    where: { companyId: req.companyId, isDefault: true },
                    data: { isDefault: false }
                });
            }
            const template = await prisma_1.prisma.invoiceTemplate.create({
                data: Object.assign(Object.assign({}, validatedData), { isDefault, company: { connect: { id: req.companyId } } })
            });
            res.status(201).json(template);
        }
        catch (error) {
            if (error instanceof zod_1.z.ZodError) {
                return res.status(400).json({ errors: error.errors });
            }
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(400).json({ message });
        }
    }
    static async update(req, res) {
        try {
            const validatedData = templateSchema.partial().parse(req.body);
            // First check if template exists and belongs to company
            const template = await prisma_1.prisma.invoiceTemplate.findFirst({
                where: {
                    id: parseInt(req.params.id),
                    companyId: req.companyId
                }
            });
            if (!template) {
                return res.status(404).json({ message: 'Template not found' });
            }
            // If this template is being set as default, unset any other defaults
            if (validatedData.isDefault) {
                await prisma_1.prisma.invoiceTemplate.updateMany({
                    where: {
                        companyId: req.companyId,
                        isDefault: true,
                        id: { not: template.id }
                    },
                    data: { isDefault: false }
                });
            }
            const updatedTemplate = await prisma_1.prisma.invoiceTemplate.update({
                where: { id: template.id },
                data: validatedData
            });
            res.json(updatedTemplate);
        }
        catch (error) {
            if (error instanceof zod_1.z.ZodError) {
                return res.status(400).json({ errors: error.errors });
            }
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(400).json({ message });
        }
    }
    static async delete(req, res) {
        try {
            // First check if template exists and belongs to company
            const template = await prisma_1.prisma.invoiceTemplate.findFirst({
                where: {
                    id: parseInt(req.params.id),
                    companyId: req.companyId
                }
            });
            if (!template) {
                return res.status(404).json({ message: 'Template not found' });
            }
            // Check if this template is used by any invoices
            const invoiceCount = await prisma_1.prisma.invoice.count({
                where: { templateId: template.id }
            });
            if (invoiceCount > 0) {
                return res.status(400).json({
                    message: 'Cannot delete template that is used by invoices'
                });
            }
            // If this was the default template, set another one as default if available
            if (template.isDefault) {
                const anotherTemplate = await prisma_1.prisma.invoiceTemplate.findFirst({
                    where: {
                        companyId: req.companyId,
                        id: { not: template.id }
                    }
                });
                if (anotherTemplate) {
                    await prisma_1.prisma.invoiceTemplate.update({
                        where: { id: anotherTemplate.id },
                        data: { isDefault: true }
                    });
                }
            }
            await prisma_1.prisma.invoiceTemplate.delete({
                where: { id: template.id }
            });
            res.status(204).send();
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(500).json({ message });
        }
    }
    static async setDefault(req, res) {
        try {
            // First check if template exists and belongs to company
            const template = await prisma_1.prisma.invoiceTemplate.findFirst({
                where: {
                    id: parseInt(req.params.id),
                    companyId: req.companyId
                }
            });
            if (!template) {
                return res.status(404).json({ message: 'Template not found' });
            }
            // Unset any existing defaults
            await prisma_1.prisma.invoiceTemplate.updateMany({
                where: { companyId: req.companyId, isDefault: true },
                data: { isDefault: false }
            });
            // Set this one as default
            const updatedTemplate = await prisma_1.prisma.invoiceTemplate.update({
                where: { id: template.id },
                data: { isDefault: true }
            });
            res.json(updatedTemplate);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(500).json({ message });
        }
    }
    static async getDefault(req, res) {
        try {
            // Get default template
            const template = await prisma_1.prisma.invoiceTemplate.findFirst({
                where: {
                    companyId: req.companyId,
                    isDefault: true
                }
            });
            if (!template) {
                // No default template found, return first one or null
                const firstTemplate = await prisma_1.prisma.invoiceTemplate.findFirst({
                    where: { companyId: req.companyId }
                });
                return res.json(firstTemplate);
            }
            res.json(template);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(500).json({ message });
        }
    }
}
exports.InvoiceTemplateController = InvoiceTemplateController;
