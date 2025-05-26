"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.JobController = void 0;
const zod_1 = require("zod");
const job_service_1 = require("../services/job.service");
const client_1 = require("@prisma/client");
const jobItem_service_1 = require("../services/jobItem.service");
const prisma_1 = require("../config/prisma");
const jobSchema = zod_1.z.object({
    title: zod_1.z.string().min(2),
    description: zod_1.z.string().optional().nullable(),
    status: zod_1.z.nativeEnum(client_1.JobStatus).optional(),
    scheduledAt: zod_1.z.string().datetime().optional().nullable(),
    endTime: zod_1.z.string().datetime().optional().nullable(),
    clientId: zod_1.z.number(),
    jobTypeId: zod_1.z.number().optional().nullable(),
    userId: zod_1.z.number().optional().nullable(),
    estimateId: zod_1.z.number().optional().nullable(),
    source: zod_1.z.string().optional().nullable(),
    tags: zod_1.z.array(zod_1.z.string()).optional(),
    // Job-specific location fields
    jobAddress: zod_1.z.string().optional().nullable(),
    jobUnit: zod_1.z.string().optional().nullable(),
    jobCity: zod_1.z.string().optional().nullable(),
    jobState: zod_1.z.string().optional().nullable(),
    jobZipCode: zod_1.z.string().optional().nullable(),
    jobCountry: zod_1.z.string().optional().nullable(),
    // Job-specific contact fields
    jobContactName: zod_1.z.string().optional().nullable(),
    jobContactPhone: zod_1.z.string().optional().nullable(),
    jobContactEmail: zod_1.z.string().optional().nullable(),
    // Financial fields
    subtotal: zod_1.z.number().optional(),
    tax: zod_1.z.number().optional(),
    total: zod_1.z.number().optional(),
    balance: zod_1.z.number().optional(),
    taxRateId: zod_1.z.number().optional().nullable()
});
const jobStatusSchema = zod_1.z.object({
    status: zod_1.z.nativeEnum(client_1.JobStatus)
});
class JobController {
    static async create(req, res) {
        try {
            if (!req.companyId) {
                return res.status(401).json({ message: 'Unauthorized' });
            }
            // Log the request body for debugging
            console.log('Job creation request body:', JSON.stringify(req.body, null, 2));
            const validatedData = jobSchema.parse(req.body);
            // Process null values to undefined for API compatibility
            const processedData = Object.assign(Object.assign({}, validatedData), { description: validatedData.description || undefined, jobTypeId: validatedData.jobTypeId === null ? undefined : validatedData.jobTypeId, userId: validatedData.userId === null ? undefined : validatedData.userId, estimateId: validatedData.estimateId === null ? undefined : validatedData.estimateId });
            // If estimate ID is provided, create job from estimate
            if (processedData.estimateId) {
                const job = await job_service_1.JobService.createFromEstimate(processedData.estimateId, req.companyId);
                return res.status(201).json(job);
            } // Otherwise create normal job
            const job = await job_service_1.JobService.create({
                title: processedData.title,
                description: processedData.description,
                status: processedData.status,
                scheduledAt: processedData.scheduledAt ? new Date(processedData.scheduledAt) : undefined,
                endTime: processedData.endTime ? new Date(processedData.endTime) : undefined,
                clientId: processedData.clientId,
                jobTypeId: processedData.jobTypeId,
                userId: processedData.userId,
                companyId: req.companyId,
                source: processedData.source || undefined,
                tags: processedData.tags,
                // Job-specific location fields
                jobAddress: processedData.jobAddress || undefined,
                jobUnit: processedData.jobUnit || undefined,
                jobCity: processedData.jobCity || undefined,
                jobState: processedData.jobState || undefined,
                jobZipCode: processedData.jobZipCode || undefined,
                jobCountry: processedData.jobCountry || undefined,
                // Job-specific contact fields
                jobContactName: processedData.jobContactName || undefined,
                jobContactPhone: processedData.jobContactPhone || undefined,
                jobContactEmail: processedData.jobContactEmail || undefined
            });
            res.status(201).json(job);
        }
        catch (error) {
            if (error instanceof zod_1.z.ZodError) {
                console.error('Job creation validation error:', error.errors);
                return res.status(400).json({
                    message: 'Validation error',
                    errors: error.errors.map(err => ({
                        path: err.path,
                        message: err.message
                    }))
                });
            }
            const message = error instanceof Error ? error.message : 'An error occurred';
            console.error('Job creation error:', message);
            res.status(400).json({ message });
        }
    }
    static async findAll(req, res) {
        try {
            if (!req.companyId) {
                return res.status(401).json({ message: 'Unauthorized' });
            }
            const filters = {};
            if (req.query.status) {
                const status = req.query.status;
                if (Object.values(client_1.JobStatus).includes(status)) {
                    filters.status = status;
                }
            }
            if (req.query.technicianId) {
                const techId = parseInt(req.query.technicianId);
                if (!isNaN(techId)) {
                    filters.technicianId = techId;
                }
            }
            const jobs = await job_service_1.JobService.findAll(req.companyId, filters);
            res.json(jobs);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(500).json({ message });
        }
    }
    static async findById(req, res) {
        var _a;
        try {
            if (!req.companyId) {
                return res.status(401).json({ message: 'Unauthorized' });
            }
            const id = parseInt(req.params.id);
            if (isNaN(id)) {
                return res.status(400).json({ message: 'Invalid job ID' });
            }
            console.log(`Fetching job with ID: ${id} for company ID: ${req.companyId}`);
            const job = await job_service_1.JobService.findById(id, req.companyId);
            if (!job) {
                return res.status(404).json({ message: 'Job not found' });
            }
            // Enhanced debugging for job items
            const jobWithItems = job;
            console.log(`Job found: ${job.title}, Has items: ${((_a = jobWithItems.items) === null || _a === void 0 ? void 0 : _a.length) || 0}`);
            if (jobWithItems.items && jobWithItems.items.length > 0) {
                console.log(`First job item: ${JSON.stringify({
                    id: jobWithItems.items[0].id,
                    name: jobWithItems.items[0].name,
                    price: jobWithItems.items[0].price,
                    hasTaxRate: !!jobWithItems.items[0].taxRate
                })}`);
            }
            else {
                console.log('Job has no items, will need to fetch them separately');
            }
            res.json(job);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            console.error('Error fetching job by ID:', error);
            res.status(500).json({ message });
        }
    }
    static async update(req, res) {
        var _a, _b, _c;
        try {
            if (!req.companyId) {
                return res.status(401).json({ message: 'Unauthorized' });
            }
            const id = parseInt(req.params.id);
            if (isNaN(id)) {
                return res.status(400).json({ message: 'Invalid job ID' });
            }
            const validatedData = jobSchema.partial().parse(req.body);
            // Process null values to undefined for API compatibility
            const processedData = Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign({}, (validatedData.title && { title: validatedData.title })), (validatedData.description !== undefined && { description: validatedData.description || undefined })), (validatedData.status && { status: validatedData.status })), (validatedData.scheduledAt && { scheduledAt: new Date(validatedData.scheduledAt) })), (validatedData.endTime && { endTime: new Date(validatedData.endTime) })), (validatedData.clientId && { clientId: validatedData.clientId })), (validatedData.jobTypeId !== undefined && {
                jobTypeId: validatedData.jobTypeId === null ? undefined : validatedData.jobTypeId
            })), (validatedData.taxRateId !== undefined && {
                taxRateId: validatedData.taxRateId === null ? undefined : validatedData.taxRateId
            })), (validatedData.source !== undefined && { source: validatedData.source || undefined })), (validatedData.subtotal !== undefined && { subtotal: validatedData.subtotal })), (validatedData.tax !== undefined && { tax: validatedData.tax })), (validatedData.total !== undefined && { total: validatedData.total })), (validatedData.balance !== undefined && { balance: validatedData.balance })), (validatedData.jobAddress !== undefined && { jobAddress: validatedData.jobAddress || undefined })), (validatedData.jobUnit !== undefined && { jobUnit: validatedData.jobUnit || undefined })), (validatedData.jobCity !== undefined && { jobCity: validatedData.jobCity || undefined })), (validatedData.jobState !== undefined && { jobState: validatedData.jobState || undefined })), (validatedData.jobZipCode !== undefined && { jobZipCode: validatedData.jobZipCode || undefined })), (validatedData.jobCountry !== undefined && { jobCountry: validatedData.jobCountry || undefined })), (validatedData.jobContactName !== undefined && { jobContactName: (_a = validatedData.jobContactName) !== null && _a !== void 0 ? _a : undefined })), (validatedData.jobContactPhone !== undefined && { jobContactPhone: (_b = validatedData.jobContactPhone) !== null && _b !== void 0 ? _b : undefined })), (validatedData.jobContactEmail !== undefined && { jobContactEmail: (_c = validatedData.jobContactEmail) !== null && _c !== void 0 ? _c : undefined }));
            const job = await job_service_1.JobService.update(id, req.companyId, processedData); // If taxRateId is being updated, update all taxable items
            if (processedData.taxRateId !== undefined) {
                const jobItemService = new jobItem_service_1.JobItemService();
                await jobItemService.updateAllItemsTaxRate(id, processedData.taxRateId);
            }
            const suppressToast = req.headers['x-suppress-toast'] === 'true';
            const extendedRes = res;
            if (suppressToast) {
                extendedRes.successWithoutToast(job);
            }
            else {
                extendedRes.successWithToast(job, 'Job updated successfully');
            }
        }
        catch (error) {
            const extendedRes = res;
            if (error instanceof zod_1.z.ZodError) {
                console.error('Job update validation error:', error.errors);
                return extendedRes.sendError(400, 'Validation error');
            }
            const message = error instanceof Error ? error.message : 'An error occurred';
            console.error('Job update error:', message);
            extendedRes.sendError(400, message);
        }
    }
    static async updateStatus(req, res) {
        try {
            if (!req.companyId) {
                return res.status(401).json({ message: 'Unauthorized' });
            }
            const id = parseInt(req.params.id);
            if (isNaN(id)) {
                return res.status(400).json({ message: 'Invalid job ID' });
            }
            const { status } = jobStatusSchema.parse(req.body);
            const job = await job_service_1.JobService.updateStatus(id, req.companyId, status);
            res.json(job);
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
            const id = parseInt(req.params.id);
            if (isNaN(id)) {
                return res.status(400).json({ message: 'Invalid job ID' });
            }
            await job_service_1.JobService.delete(id, req.companyId);
            res.status(204).send();
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(500).json({ message });
        }
    }
    static async getMetrics(req, res) {
        try {
            if (!req.companyId) {
                return res.status(401).json({ message: 'Unauthorized' });
            }
            // Get all open jobs
            const openJobs = await prisma_1.prisma.job.findMany({
                where: {
                    companyId: req.companyId,
                    status: {
                        in: [
                            client_1.JobStatus.InProgress,
                            client_1.JobStatus.Pending,
                            client_1.JobStatus.WaitingOnParts,
                            client_1.JobStatus.AwaitingApproval,
                            client_1.JobStatus.Unscheduled
                        ]
                    }
                }
            });
            // Get total jobs count
            const totalJobs = await prisma_1.prisma.job.count({
                where: {
                    companyId: req.companyId
                }
            });
            // Get pending estimates count
            const estimatesPending = await prisma_1.prisma.estimate.count({
                where: {
                    companyId: req.companyId,
                    status: 'Pending'
                }
            }); // Count invoices with unpaid balance
            const overdueInvoices = await prisma_1.prisma.invoice.count({
                where: {
                    companyId: req.companyId,
                    balance: {
                        gt: 0
                    }
                }
            });
            const metrics = {
                openJobs: openJobs.length,
                totalJobs,
                estimatesPending,
                overdueInvoices,
                details: {
                    inProgress: openJobs.filter(job => job.status === client_1.JobStatus.InProgress).length,
                    pending: openJobs.filter(job => job.status === client_1.JobStatus.Pending).length,
                    waitingOnParts: openJobs.filter(job => job.status === client_1.JobStatus.WaitingOnParts).length,
                    awaitingApproval: openJobs.filter(job => job.status === client_1.JobStatus.AwaitingApproval).length,
                    unscheduled: openJobs.filter(job => job.status === client_1.JobStatus.Unscheduled).length
                }
            };
            res.locals.data = metrics;
            return res.status(200).json(res.locals);
        }
        catch (error) {
            console.error('Error getting job metrics:', error);
            return res.status(500).json({ message: 'Failed to get job metrics' });
        }
    }
}
exports.JobController = JobController;
