"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.JobSourceController = void 0;
const prisma_1 = require("../config/prisma");
const zod_1 = require("zod");
// Define the default job sources that will be available to all companies
const DEFAULT_JOB_SOURCES = [
    'Google',
    'Website',
    'Referral',
    'Social Media',
    'Repeat Customer',
    'Phone',
    'Direct Mail',
    'Partner Referral',
    'Other'
];
// Validation schema for job source
const jobSourceSchema = zod_1.z.object({
    name: zod_1.z.string().min(1, "Name is required"),
    displayOrder: zod_1.z.number().default(0),
    isActive: zod_1.z.boolean().default(true)
});
class JobSourceController {
    static async getAll(req, res, next) {
        try {
            if (!req.companyId) {
                res.status(401).json({
                    status: 'error',
                    message: 'Unauthorized - Company context required'
                });
                return next();
            }
            const jobSources = await prisma_1.prisma.jobSource.findMany({
                where: {
                    companyId: req.companyId
                },
                orderBy: {
                    displayOrder: 'asc'
                }
            });
            // If no job sources found, create defaults for this company
            if (jobSources.length === 0) {
                const defaultSourcesData = DEFAULT_JOB_SOURCES.map((name, index) => ({
                    name,
                    displayOrder: index,
                    companyId: req.companyId,
                    isActive: true
                }));
                await prisma_1.prisma.jobSource.createMany({
                    data: defaultSourcesData
                });
                const newJobSources = await prisma_1.prisma.jobSource.findMany({
                    where: {
                        companyId: req.companyId
                    },
                    orderBy: {
                        displayOrder: 'asc'
                    }
                });
                res.json({
                    status: 'success',
                    data: newJobSources
                });
            }
            else {
                res.json({
                    status: 'success',
                    data: jobSources
                });
            }
            return next();
        }
        catch (error) {
            console.error('Error fetching job sources:', error);
            res.status(500).json({
                status: 'error',
                message: 'Failed to fetch job sources'
            });
            return next();
        }
    }
    static async create(req, res, next) {
        try {
            if (!req.companyId) {
                res.status(401).json({
                    status: 'error',
                    message: 'Unauthorized - Company context required'
                });
                return next();
            }
            const validatedData = jobSourceSchema.parse(req.body);
            const jobSource = await prisma_1.prisma.jobSource.create({
                data: Object.assign(Object.assign({}, validatedData), { companyId: req.companyId })
            });
            res.status(201).json({
                status: 'success',
                data: jobSource
            });
            return next();
        }
        catch (error) {
            if (error instanceof zod_1.z.ZodError) {
                res.status(400).json({
                    status: 'error',
                    message: 'Validation error',
                    errors: error.errors
                });
            }
            else {
                console.error('Error creating job source:', error);
                res.status(500).json({
                    status: 'error',
                    message: 'Failed to create job source'
                });
            }
            return next();
        }
    }
    static async update(req, res, next) {
        try {
            if (!req.companyId) {
                res.status(401).json({
                    status: 'error',
                    message: 'Unauthorized - Company context required'
                });
                return next();
            }
            const id = parseInt(req.params.id);
            if (isNaN(id)) {
                res.status(400).json({
                    status: 'error',
                    message: 'Invalid job source ID'
                });
                return next();
            }
            const validatedData = jobSourceSchema.parse(req.body);
            // Verify the job source belongs to the company
            const existingJobSource = await prisma_1.prisma.jobSource.findFirst({
                where: {
                    id,
                    companyId: req.companyId
                }
            });
            if (!existingJobSource) {
                res.status(404).json({
                    status: 'error',
                    message: 'Job source not found'
                });
                return next();
            }
            const updatedJobSource = await prisma_1.prisma.jobSource.update({
                where: { id },
                data: validatedData
            });
            res.json({
                status: 'success',
                data: updatedJobSource
            });
            return next();
        }
        catch (error) {
            if (error instanceof zod_1.z.ZodError) {
                res.status(400).json({
                    status: 'error',
                    message: 'Validation error',
                    errors: error.errors
                });
            }
            else {
                console.error('Error updating job source:', error);
                res.status(500).json({
                    status: 'error',
                    message: 'Failed to update job source'
                });
            }
            return next();
        }
    }
    static async delete(req, res, next) {
        try {
            if (!req.companyId) {
                res.status(401).json({
                    status: 'error',
                    message: 'Unauthorized - Company context required'
                });
                return next();
            }
            const id = parseInt(req.params.id);
            if (isNaN(id)) {
                res.status(400).json({
                    status: 'error',
                    message: 'Invalid job source ID'
                });
                return next();
            }
            // Verify the job source belongs to the company
            const existingJobSource = await prisma_1.prisma.jobSource.findFirst({
                where: {
                    id,
                    companyId: req.companyId
                }
            });
            if (!existingJobSource) {
                res.status(404).json({
                    status: 'error',
                    message: 'Job source not found'
                });
                return next();
            }
            await prisma_1.prisma.jobSource.delete({
                where: { id }
            });
            res.json({
                status: 'success',
                message: 'Job source deleted successfully'
            });
            return next();
        }
        catch (error) {
            console.error('Error deleting job source:', error);
            res.status(500).json({
                status: 'error',
                message: 'Failed to delete job source'
            });
            return next();
        }
    }
}
exports.JobSourceController = JobSourceController;
