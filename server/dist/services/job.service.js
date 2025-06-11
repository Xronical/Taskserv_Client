"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.JobService = void 0;
const prisma_1 = require("../config/prisma");
const client_1 = require("@prisma/client");
const jobNumbering_service_1 = require("./jobNumbering.service");
class JobService {
    static async create(data) {
        var _a;
        console.log('Job service create data:', JSON.stringify(data, null, 2));
        // Generate the next job identifier using the numbering service
        const { jobNumber, jobIdentifier } = await jobNumbering_service_1.JobNumberingService.getNextJobIdentifier(data.companyId);
        // If tax rate is not provided, try to find the default one
        let taxRateId = data.taxRateId;
        if (!taxRateId) {
            try {
                const defaultTaxRate = await prisma_1.prisma.taxRate.findFirst({
                    where: {
                        companyId: data.companyId,
                        isDefault: true,
                        isActive: true
                    }
                });
                if (defaultTaxRate) {
                    taxRateId = defaultTaxRate.id;
                }
            }
            catch (error) {
                console.error('Failed to find default tax rate:', error);
            }
        }
        const createData = Object.assign(Object.assign(Object.assign(Object.assign({ title: data.title, description: data.description, status: data.status || client_1.JobStatus.Submitted, scheduledAt: data.scheduledAt, endTime: data.endTime, jobNumber: jobNumber, jobIdentifier: jobIdentifier, client: { connect: { id: data.clientId } }, company: { connect: { id: data.companyId } }, source: data.source, tags: data.tags || [], 
            // Job-specific location fields
            jobAddress: data.jobAddress, jobUnit: data.jobUnit, jobCity: data.jobCity, jobState: data.jobState, jobZipCode: data.jobZipCode, jobCountry: data.jobCountry, 
            // Job-specific contact fields
            jobContactName: data.jobContactName, jobContactPhone: data.jobContactPhone, jobContactEmail: data.jobContactEmail, 
            // Financial fields
            subtotal: data.subtotal || 0, tax: data.tax || 0, total: data.total || 0, balance: data.balance || 0, isDeleted: false }, (data.jobTypeId && { jobType: { connect: { id: data.jobTypeId } } })), (data.userId && { user: { connect: { id: data.userId } } })), (data.estimateId && { estimate: { connect: { id: data.estimateId } } })), (taxRateId && { taxRate: { connect: { id: taxRateId } } }));
        const job = await prisma_1.prisma.job.create({
            data: createData,
            include: {
                client: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        phone: true,
                        address: true,
                        unit: true,
                        city: true,
                        state: true,
                        zipCode: true,
                        country: true
                    }
                },
                jobType: true,
                user: true,
                estimate: true,
                taxRate: true
            }
        }); // If the job has scheduling information, create a calendar event for it
        if (job.scheduledAt) {
            try {
                console.log(`Creating calendar event for job #${job.id} scheduled at ${job.scheduledAt}`);
                // Calculate end time if not provided (use job type duration or default 1 hour)
                let eventEndTime = job.endTime;
                if (!eventEndTime) {
                    if ((_a = job.jobType) === null || _a === void 0 ? void 0 : _a.duration) {
                        // If job type has a duration in minutes, use it
                        eventEndTime = new Date(job.scheduledAt);
                        eventEndTime.setMinutes(eventEndTime.getMinutes() + job.jobType.duration);
                    }
                    else {
                        // Default to 1 hour appointment
                        eventEndTime = new Date(job.scheduledAt);
                        eventEndTime.setHours(eventEndTime.getHours() + 1);
                    }
                }
                // Create calendar event for this job
                const eventTitle = job.client ? `${job.client.name} - ${job.title}` : job.title;
                const calendarEvent = await prisma_1.prisma.calendarEvent.create({
                    data: {
                        title: eventTitle,
                        startTime: job.scheduledAt,
                        endTime: eventEndTime,
                        companyId: job.companyId,
                        userId: job.userId,
                        jobId: job.id
                    }
                });
                console.log(`Successfully created calendar event #${calendarEvent.id} for job #${job.id}`);
            }
            catch (error) {
                console.error(`Failed to create calendar event for job #${job.id}:`, error);
                // Continue without failing the job creation
            }
        }
        else {
            console.log(`Job #${job.id} has no scheduled time, skipping calendar event creation`);
        }
        return job;
    }
    static async findAll(companyId, filters) {
        var _a, _b, _c, _d;
        console.log('🔍 JobService.findAll - Called with:', {
            companyId,
            filters,
            timestamp: new Date().toISOString()
        });
        const jobs = await prisma_1.prisma.job.findMany({
            where: Object.assign(Object.assign({ companyId, isDeleted: false }, ((filters === null || filters === void 0 ? void 0 : filters.status) ? { status: filters.status } : {})), ((filters === null || filters === void 0 ? void 0 : filters.technicianId) ? { userId: filters.technicianId } : {})), include: {
                client: {
                    select: {
                        id: true,
                        clientNumber: true,
                        name: true,
                        email: true,
                        phone: true,
                        address: true,
                        unit: true,
                        city: true,
                        state: true,
                        zipCode: true,
                        country: true
                    }
                },
                jobType: true,
                user: true,
                tasks: {
                    where: {
                        done: false
                    }
                },
                lead: true,
                taxRate: true,
                items: {
                    include: {
                        taxRate: true,
                        pricebookItem: true
                    }
                }
            },
            orderBy: [
                { status: 'asc' },
                { scheduledAt: 'asc' },
                { createdAt: 'desc' }
            ]
        });
        console.log('🔍 JobService.findAll - Database query returned:', {
            totalJobs: jobs.length,
            companyIdQueried: companyId,
            jobNumbers: jobs.map(job => job.jobNumber).sort((a, b) => a - b),
            hasJob5477: jobs.some(job => job.jobNumber === 5477),
            job5477Details: jobs.find(job => job.jobNumber === 5477) ? {
                id: (_a = jobs.find(job => job.jobNumber === 5477)) === null || _a === void 0 ? void 0 : _a.id,
                jobNumber: (_b = jobs.find(job => job.jobNumber === 5477)) === null || _b === void 0 ? void 0 : _b.jobNumber,
                title: (_c = jobs.find(job => job.jobNumber === 5477)) === null || _c === void 0 ? void 0 : _c.title,
                companyId: (_d = jobs.find(job => job.jobNumber === 5477)) === null || _d === void 0 ? void 0 : _d.companyId
            } : null
        });
        return jobs;
    }
    static async findById(id, companyId) {
        const job = await prisma_1.prisma.job.findFirst({
            where: {
                id,
                companyId,
                isDeleted: false
            }, include: {
                client: {
                    select: {
                        id: true,
                        clientNumber: true,
                        name: true,
                        email: true,
                        phone: true,
                        address: true,
                        unit: true,
                        city: true,
                        state: true,
                        zipCode: true,
                        country: true
                    }
                },
                jobType: true,
                user: true,
                tasks: true,
                estimate: true,
                taxRate: true,
                items: {
                    include: {
                        taxRate: true,
                        pricebookItem: true
                    }
                }
            }
        });
        return job;
    }
    static async findByJobNumber(jobNumber, companyId) {
        const job = await prisma_1.prisma.job.findFirst({
            where: {
                jobNumber,
                companyId,
                isDeleted: false
            },
            include: {
                client: {
                    select: {
                        id: true,
                        clientNumber: true,
                        name: true,
                        email: true,
                        phone: true,
                        address: true,
                        unit: true,
                        city: true,
                        state: true,
                        zipCode: true,
                        country: true
                    }
                },
                jobType: true,
                user: true,
                tasks: true,
                estimate: true,
                taxRate: true,
                items: {
                    include: {
                        taxRate: true,
                        pricebookItem: true
                    }
                }
            }
        });
        return job;
    }
    static async createFromEstimate(estimateId, companyId) {
        const estimate = await prisma_1.prisma.estimate.findFirst({
            where: {
                id: estimateId,
                companyId
            },
            include: {
                client: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        phone: true,
                        address: true
                    }
                }
            }
        });
        if (!estimate) {
            throw new Error('Estimate not found or does not belong to company');
        }
        // Generate the next job number for this company
        const lastJob = await prisma_1.prisma.job.findFirst({
            where: { companyId: companyId },
            orderBy: { jobNumber: 'desc' },
            select: { jobNumber: true }
        });
        const nextJobNumber = ((lastJob === null || lastJob === void 0 ? void 0 : lastJob.jobNumber) || 0) + 1;
        // Create job from estimate
        const job = await prisma_1.prisma.job.create({
            data: {
                title: estimate.title,
                description: estimate.description,
                status: client_1.JobStatus.Submitted,
                jobNumber: nextJobNumber,
                client: { connect: { id: estimate.clientId } },
                company: { connect: { id: companyId } },
                estimate: { connect: { id: estimate.id } }
            },
            include: {
                client: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        phone: true,
                        address: true,
                        unit: true,
                        city: true,
                        state: true,
                        zipCode: true,
                        country: true
                    }
                },
                jobType: true,
                user: true,
                estimate: true
            }
        });
        return job;
    }
    static async update(id, companyId, data) {
        var _a;
        // First verify job exists and belongs to company
        const job = await this.findById(id, companyId);
        if (!job) {
            throw new Error('Job not found or does not belong to company');
        }
        const updatedJob = await prisma_1.prisma.job.update({
            where: { id },
            data: Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign({}, (data.title && { title: data.title })), (data.description !== undefined && { description: data.description })), (data.status && { status: data.status })), (data.scheduledAt && { scheduledAt: data.scheduledAt })), (data.endTime && { endTime: data.endTime })), (data.clientId && { client: { connect: { id: data.clientId } } })), (data.jobTypeId && { jobType: { connect: { id: data.jobTypeId } } })), (data.userId && { user: { connect: { id: data.userId } } })), (data.source !== undefined && { source: data.source })), (data.tags !== undefined && { tags: data.tags })), (data.jobAddress !== undefined && { jobAddress: data.jobAddress })), (data.jobUnit !== undefined && { jobUnit: data.jobUnit })), (data.jobCity !== undefined && { jobCity: data.jobCity })), (data.jobState !== undefined && { jobState: data.jobState })), (data.jobZipCode !== undefined && { jobZipCode: data.jobZipCode })), (data.jobCountry !== undefined && { jobCountry: data.jobCountry })), (data.jobContactPhone !== undefined && { jobContactPhone: data.jobContactPhone })), (data.jobContactEmail !== undefined && { jobContactEmail: data.jobContactEmail })), (data.subtotal !== undefined && { subtotal: data.subtotal })), (data.tax !== undefined && { tax: data.tax })), (data.total !== undefined && { total: data.total })), (data.balance !== undefined && { balance: data.balance })), (data.taxRateId !== undefined && {
                taxRate: data.taxRateId ? { connect: { id: data.taxRateId } } : { disconnect: true }
            })),
            include: {
                client: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        phone: true,
                        address: true,
                        unit: true,
                        city: true,
                        state: true,
                        zipCode: true,
                        country: true
                    }
                },
                jobType: true,
                user: true,
                tasks: true,
                taxRate: true
            }
        }); // If the job's scheduling information has changed, update the calendar event
        if (data.scheduledAt || data.endTime || data.status || data.title || data.userId) {
            try {
                console.log(`Job #${id} updated with scheduling changes, updating calendar events`);
                // Find existing calendar event for this job
                const existingEvent = await prisma_1.prisma.calendarEvent.findFirst({
                    where: {
                        jobId: id,
                        companyId
                    }
                });
                // If job is cancelled or unscheduled, delete the calendar event
                if (data.status === client_1.JobStatus.Cancelled || data.status === client_1.JobStatus.Unscheduled) {
                    if (existingEvent) {
                        console.log(`Deleting calendar event #${existingEvent.id} for cancelled/unscheduled job #${id}`);
                        await prisma_1.prisma.calendarEvent.delete({
                            where: { id: existingEvent.id }
                        });
                    }
                }
                // Otherwise update or create event
                else {
                    // Calculate end time if not provided (use job type duration or default 1 hour)
                    let eventEndTime = updatedJob.endTime;
                    if (!eventEndTime && updatedJob.scheduledAt) {
                        if ((_a = updatedJob.jobType) === null || _a === void 0 ? void 0 : _a.duration) {
                            // If job type has a duration in minutes, use it
                            eventEndTime = new Date(updatedJob.scheduledAt);
                            eventEndTime.setMinutes(eventEndTime.getMinutes() + updatedJob.jobType.duration);
                        }
                        else {
                            // Default to 1 hour appointment
                            eventEndTime = new Date(updatedJob.scheduledAt);
                            eventEndTime.setHours(eventEndTime.getHours() + 1);
                        }
                    }
                    const eventTitle = updatedJob.client
                        ? `${updatedJob.client.name} - ${updatedJob.title}`
                        : updatedJob.title;
                    if (existingEvent) {
                        // Update existing calendar event
                        console.log(`Updating calendar event #${existingEvent.id} for job #${id}`);
                        await prisma_1.prisma.calendarEvent.update({
                            where: { id: existingEvent.id },
                            data: Object.assign(Object.assign(Object.assign({ title: eventTitle }, (updatedJob.scheduledAt && { startTime: updatedJob.scheduledAt })), (eventEndTime && { endTime: eventEndTime })), (data.userId && { userId: data.userId }))
                        });
                    }
                    else if (updatedJob.scheduledAt) {
                        // Create new calendar event
                        console.log(`Creating new calendar event for job #${id} (previously had none)`);
                        await prisma_1.prisma.calendarEvent.create({
                            data: {
                                title: eventTitle,
                                startTime: updatedJob.scheduledAt,
                                endTime: eventEndTime || new Date(updatedJob.scheduledAt.getTime() + 60 * 60 * 1000), // 1 hour default
                                companyId: updatedJob.companyId,
                                userId: updatedJob.userId,
                                jobId: updatedJob.id
                            }
                        });
                    }
                }
            }
            catch (error) {
                console.error(`Failed to update calendar event for job #${id}:`, error);
                // Continue without failing the job update
            }
        }
        return updatedJob;
    }
    static async updateStatus(id, companyId, status) {
        // First verify job exists and belongs to company
        const job = await this.findById(id, companyId);
        if (!job) {
            throw new Error('Job not found or does not belong to company');
        }
        // Validate status transitions
        if (job.status === client_1.JobStatus.Completed && status !== client_1.JobStatus.Cancelled) {
            throw new Error('Cannot change status of completed job');
        }
        const updatedJob = await prisma_1.prisma.job.update({
            where: { id },
            data: Object.assign({ status }, (status === client_1.JobStatus.Completed ? {
                tasks: {
                    updateMany: {
                        where: { done: false },
                        data: { done: true }
                    }
                }
            } : {})),
            include: {
                client: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        phone: true,
                        address: true,
                        unit: true,
                        city: true,
                        state: true,
                        zipCode: true,
                        country: true
                    }
                },
                jobType: true,
                user: true,
                tasks: true,
                taxRate: true
            }
        });
        return updatedJob;
    }
    static async delete(id, companyId) {
        // First verify job exists and belongs to company
        const job = await this.findById(id, companyId);
        if (!job) {
            throw new Error('Job not found or does not belong to company');
        }
        return prisma_1.prisma.job.update({
            where: { id },
            data: {
                isDeleted: true,
                status: client_1.JobStatus.Cancelled
            }
        });
    }
}
exports.JobService = JobService;
