"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EstimateController = void 0;
const estimate_service_1 = require("../services/estimate.service");
const zod_1 = require("zod");
const client_1 = require("@prisma/client");
// Schema for estimate items
const estimateItemSchema = zod_1.z.object({
    id: zod_1.z.number().optional(),
    name: zod_1.z.string().min(1),
    description: zod_1.z.string().nullable().optional(),
    quantity: zod_1.z.number().min(1),
    price: zod_1.z.number().min(0),
    tax: zod_1.z.number().min(0).max(100).optional(),
    pricebookItemId: zod_1.z.number().nullable().optional()
});
// Schema for creating/updating estimates
const estimateSchema = zod_1.z.object({
    title: zod_1.z.string().min(2),
    description: zod_1.z.string().nullable().optional(),
    clientId: zod_1.z.number(),
    status: zod_1.z.nativeEnum(client_1.EstimateStatus).optional(),
    termsAndConditions: zod_1.z.string().nullable().optional(),
    validUntil: zod_1.z.string().nullable().optional(),
    items: zod_1.z.array(estimateItemSchema)
});
// Schema for status updates
const statusUpdateSchema = zod_1.z.object({
    status: zod_1.z.nativeEnum(client_1.EstimateStatus)
});
// Schema for email data
const emailSchema = zod_1.z.object({
    to: zod_1.z.string().email(),
    cc: zod_1.z.string().optional(),
    bcc: zod_1.z.string().optional(),
    subject: zod_1.z.string().min(1),
    message: zod_1.z.string().min(1),
    attachPdf: zod_1.z.boolean(),
    sendCopy: zod_1.z.boolean()
});
class EstimateController {
    static async create(req, res) {
        try {
            if (!req.companyId) {
                return res.status(401).json({ message: 'Unauthorized' });
            }
            const validatedData = estimateSchema.parse(req.body);
            const createData = Object.assign(Object.assign({}, validatedData), { companyId: req.companyId, validUntil: validatedData.validUntil ? new Date(validatedData.validUntil) : null });
            const estimate = await estimate_service_1.EstimateService.create(createData);
            res.status(201).json(estimate);
        }
        catch (error) {
            if (error instanceof zod_1.z.ZodError) {
                return res.status(400).json({ errors: error.errors });
            }
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(400).json({ message });
        }
    }
    static async findAll(req, res) {
        try {
            if (!req.companyId) {
                return res.status(401).json({ message: 'Unauthorized' });
            }
            const estimates = await estimate_service_1.EstimateService.findAll(req.companyId);
            res.json(estimates);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(500).json({ message });
        }
    }
    static async findById(req, res) {
        try {
            if (!req.companyId) {
                return res.status(401).json({ message: 'Unauthorized' });
            }
            const estimate = await estimate_service_1.EstimateService.findById(parseInt(req.params.id), req.companyId);
            if (!estimate) {
                return res.status(404).json({ message: 'Estimate not found' });
            }
            res.json(estimate);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(500).json({ message });
        }
    }
    static async update(req, res) {
        try {
            if (!req.companyId) {
                return res.status(401).json({ message: 'Unauthorized' });
            }
            const validatedData = estimateSchema.parse(req.body);
            const updateData = Object.assign(Object.assign({}, validatedData), { validUntil: validatedData.validUntil ? new Date(validatedData.validUntil) : null });
            const estimate = await estimate_service_1.EstimateService.update(parseInt(req.params.id), req.companyId, updateData);
            res.json(estimate);
        }
        catch (error) {
            if (error instanceof zod_1.z.ZodError) {
                return res.status(400).json({ errors: error.errors });
            }
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(400).json({ message });
        }
    }
    static async updateStatus(req, res) {
        try {
            if (!req.companyId) {
                return res.status(401).json({ message: 'Unauthorized' });
            }
            const { status } = statusUpdateSchema.parse(req.body);
            const estimate = await estimate_service_1.EstimateService.updateStatus(parseInt(req.params.id), req.companyId, status);
            res.json(estimate);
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
            if (!req.companyId) {
                return res.status(401).json({ message: 'Unauthorized' });
            }
            await estimate_service_1.EstimateService.delete(parseInt(req.params.id), req.companyId);
            res.status(204).send();
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(500).json({ message });
        }
    }
    static async convertToJob(req, res) {
        try {
            if (!req.companyId) {
                return res.status(401).json({ message: 'Unauthorized' });
            }
            const result = await estimate_service_1.EstimateService.convertToJob(parseInt(req.params.id), req.companyId);
            res.json(result);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(400).json({ message });
        }
    }
    static async getAvailablePricebookItems(req, res) {
        try {
            if (!req.companyId) {
                return res.status(401).json({ message: 'Unauthorized' });
            }
            const items = await estimate_service_1.EstimateService.getAvailablePricebookItems(req.companyId);
            res.json(items);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(500).json({ message });
        }
    }
    static async generatePDF(req, res) {
        try {
            if (!req.companyId) {
                return res.status(401).json({ message: 'Unauthorized' });
            }
            const pdfPath = await estimate_service_1.EstimateService.generatePDF(parseInt(req.params.id), req.companyId);
            // Return the file for download
            return res.download(pdfPath, `Estimate-${req.params.id}.pdf`, (err) => {
                if (err) {
                    console.error('Error sending PDF:', err);
                }
            });
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(500).json({ message });
        }
    }
    static async sendEmail(req, res) {
        try {
            if (!req.companyId) {
                return res.status(401).json({ message: 'Unauthorized' });
            }
            const validatedData = emailSchema.parse(req.body);
            await estimate_service_1.EstimateService.sendEmail(parseInt(req.params.id), req.companyId, validatedData);
            res.json({ message: 'Estimate sent successfully' });
        }
        catch (error) {
            if (error instanceof zod_1.z.ZodError) {
                return res.status(400).json({ errors: error.errors });
            }
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(400).json({ message });
        }
    }
}
exports.EstimateController = EstimateController;
