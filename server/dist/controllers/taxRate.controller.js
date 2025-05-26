"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteTaxRate = exports.updateTaxRate = exports.createTaxRate = exports.getTaxRate = exports.getTaxRates = void 0;
const zod_1 = require("zod");
const prisma_1 = require("../config/prisma");
const errors_1 = require("../errors");
const taxRate_service_1 = require("../services/taxRate.service");
const taxRateSchema = zod_1.z.object({
    name: zod_1.z.string().min(1),
    rate: zod_1.z.number().min(0).max(100),
    description: zod_1.z.string().optional(),
    isDefault: zod_1.z.boolean().optional(),
    isActive: zod_1.z.boolean().optional(),
    isGrouped: zod_1.z.boolean().optional(),
    agencyInfo: zod_1.z.string().optional()
});
const getTaxRates = async (req, res) => {
    try {
        if (!req.companyId) {
            return res.sendError(401, 'Unauthorized');
        }
        const taxRates = await taxRate_service_1.TaxRateService.findAll(req.companyId);
        console.log(`Found ${taxRates.length} tax rates for company ${req.companyId}`);
        // Check if this is a request from job items tab (check headers)
        const suppressToast = req.headers['x-suppress-toast'] === 'true';
        if (suppressToast) {
            res.successWithoutToast(taxRates);
        }
        else {
            res.successWithToast(taxRates, 'Tax rates loaded successfully');
        }
    }
    catch (error) {
        console.error('Error in getTaxRates controller:', error);
        res.sendError(500, error instanceof Error ? error.message : 'An unknown error occurred');
    }
};
exports.getTaxRates = getTaxRates;
// Get a single tax rate by ID
const getTaxRate = async (req, res) => {
    try {
        if (!req.companyId) {
            return res.sendError(401, 'Unauthorized');
        }
        const { id } = req.params;
        const taxRate = await taxRate_service_1.TaxRateService.findById(Number(id), req.companyId);
        // Check if this is a request from job items tab (check headers)
        const suppressToast = req.headers['x-suppress-toast'] === 'true';
        if (suppressToast) {
            res.successWithoutToast(taxRate);
        }
        else {
            res.successWithToast(taxRate, 'Tax rate loaded successfully');
        }
    }
    catch (error) {
        if (error instanceof errors_1.NotFoundError) {
            res.sendError(404, error.message);
        }
        else {
            res.sendError(500, error instanceof Error ? error.message : 'An unknown error occurred');
        }
    }
};
exports.getTaxRate = getTaxRate;
// Create a new tax rate
const createTaxRate = async (req, res) => {
    try {
        if (!req.companyId) {
            return res.status(401).json({
                status: 'error',
                message: 'Unauthorized'
            });
        }
        const validatedData = taxRateSchema.parse(req.body);
        const taxRate = await taxRate_service_1.TaxRateService.create(Object.assign(Object.assign({}, validatedData), { companyId: req.companyId }));
        res.status(201).json({
            status: 'success',
            data: taxRate,
        });
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            return res.status(400).json({
                status: 'error',
                message: 'Validation error',
                errors: error.errors.map(err => ({
                    path: err.path,
                    message: err.message
                }))
            });
        }
        else if (error instanceof errors_1.BadRequestError) {
            res.status(400).json({
                status: 'error',
                message: error.message,
            });
        }
        else {
            res.status(500).json({
                status: 'error',
                message: error instanceof Error ? error.message : 'An unknown error occurred',
            });
        }
    }
};
exports.createTaxRate = createTaxRate;
// Update a tax rate
const updateTaxRate = async (req, res) => {
    try {
        if (!req.companyId) {
            return res.sendError(401, 'Unauthorized');
        }
        const { id } = req.params;
        const validatedData = taxRateSchema.parse(req.body);
        // Additional validation and update
        const taxRate = await taxRate_service_1.TaxRateService.update(Number(id), req.companyId, validatedData);
        // Check if this is a request from job items tab (check headers)
        const suppressToast = req.headers['x-suppress-toast'] === 'true';
        const successMessage = req.headers['x-success-message'];
        if (suppressToast) {
            res.successWithoutToast(taxRate);
        }
        else {
            res.successWithToast(taxRate, successMessage || 'Tax rate updated successfully');
        }
    }
    catch (error) {
        if (error instanceof errors_1.NotFoundError) {
            res.sendError(404, error.message);
        }
        else if (error instanceof zod_1.z.ZodError) {
            res.sendError(400, 'Validation error: ' + error.errors.map(e => e.message).join(', '));
        }
        else {
            res.sendError(500, error instanceof Error ? error.message : 'An unknown error occurred');
        }
    }
};
exports.updateTaxRate = updateTaxRate;
// Delete a tax rate
const deleteTaxRate = async (req, res) => {
    try {
        const { id } = req.params;
        const existingTaxRate = await prisma_1.prisma.taxRate.findUnique({
            where: {
                id: Number(id),
            },
        });
        if (!existingTaxRate) {
            throw new errors_1.NotFoundError(`Tax rate with ID ${id} not found`);
        }
        // Check if this tax rate is being used by any job items
        const jobItemsUsingTaxRate = await prisma_1.prisma.jobItem.count({
            where: {
                taxRateId: Number(id),
            },
        });
        if (jobItemsUsingTaxRate > 0) {
            // Instead of deleting, mark as inactive
            await prisma_1.prisma.taxRate.update({
                where: {
                    id: Number(id),
                },
                data: {
                    isActive: false,
                },
            });
            res.json({
                status: 'success',
                message: `Tax rate is in use by ${jobItemsUsingTaxRate} job items. It has been marked as inactive instead of being deleted.`,
            });
        }
        else {
            // Safe to delete
            await prisma_1.prisma.taxRate.delete({
                where: {
                    id: Number(id),
                },
            });
            res.json({
                status: 'success',
                message: 'Tax rate deleted successfully',
            });
        }
    }
    catch (error) {
        if (error instanceof errors_1.NotFoundError) {
            res.status(404).json({
                status: 'error',
                message: error.message,
            });
        }
        else {
            res.status(500).json({
                status: 'error',
                message: error instanceof Error ? error.message : 'An unknown error occurred',
            });
        }
    }
};
exports.deleteTaxRate = deleteTaxRate;
