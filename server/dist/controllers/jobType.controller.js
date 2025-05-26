"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.JobTypeController = void 0;
const prisma_1 = require("../config/prisma");
const zod_1 = require("zod");
const jobTypeSchema = zod_1.z.object({
    name: zod_1.z.string().min(2),
    duration: zod_1.z.number().min(0).default(60),
    displayOrder: zod_1.z.number().min(0).default(0),
    isActive: zod_1.z.boolean().default(true)
});
class JobTypeController {
    static async getAll(req, res, next) {
        try {
            if (!req.companyId) {
                res.status(401).json({
                    status: 'error',
                    message: 'Unauthorized - Company context required'
                });
                return next();
            }
            const jobTypes = await prisma_1.prisma.jobType.findMany({
                where: {
                    companyId: req.companyId
                },
                orderBy: { displayOrder: 'asc' },
                select: {
                    id: true,
                    name: true,
                    duration: true,
                    displayOrder: true,
                    isActive: true
                }
            });
            res.json({
                status: 'success',
                data: jobTypes
            });
            return next();
        }
        catch (error) {
            console.error('Error fetching job types:', error);
            res.status(500).json({
                status: 'error',
                message: 'Failed to fetch job types'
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
            const validatedData = jobTypeSchema.parse(req.body);
            const jobType = await prisma_1.prisma.jobType.create({
                data: Object.assign(Object.assign({}, validatedData), { companyId: req.companyId })
            });
            res.status(201).json({
                status: 'success',
                data: jobType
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
                return next();
            }
            console.error('Error creating job type:', error);
            res.status(500).json({
                status: 'error',
                message: 'Failed to create job type'
            });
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
                    message: 'Invalid job type ID'
                });
                return next();
            }
            const validatedData = jobTypeSchema.partial().parse(req.body);
            const jobType = await prisma_1.prisma.jobType.update({
                where: {
                    id,
                    companyId: req.companyId
                },
                data: validatedData
            });
            res.json({
                status: 'success',
                data: jobType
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
                return next();
            }
            console.error('Error updating job type:', error);
            res.status(500).json({
                status: 'error',
                message: 'Failed to update job type'
            });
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
                    message: 'Invalid job type ID'
                });
                return next();
            }
            // Instead of deleting, we'll just set isActive to false
            await prisma_1.prisma.jobType.update({
                where: {
                    id,
                    companyId: req.companyId
                },
                data: {
                    isActive: false
                }
            });
            res.json({
                status: 'success',
                message: 'Job type deleted successfully'
            });
            return next();
        }
        catch (error) {
            console.error('Error deleting job type:', error);
            res.status(500).json({
                status: 'error',
                message: 'Failed to delete job type'
            });
            return next();
        }
    }
}
exports.JobTypeController = JobTypeController;
