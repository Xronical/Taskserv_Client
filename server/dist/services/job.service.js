"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.JobService = void 0;
const prisma_1 = require("../config/prisma");
const client_1 = require("@prisma/client");
class JobService {
    static async create(data) {
        console.log('Job service create data:', JSON.stringify(data, null, 2));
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
        const createData = Object.assign(Object.assign(Object.assign(Object.assign({ title: data.title, description: data.description, status: data.status || client_1.JobStatus.Submitted, scheduledAt: data.scheduledAt, endTime: data.endTime, client: { connect: { id: data.clientId } }, company: { connect: { id: data.companyId } }, source: data.source, tags: data.tags || [], 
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
        });
        return job;
    }
    static async findAll(companyId, filters) {
        const jobs = await prisma_1.prisma.job.findMany({
            where: Object.assign(Object.assign({ companyId, isDeleted: false }, ((filters === null || filters === void 0 ? void 0 : filters.status) ? { status: filters.status } : {})), ((filters === null || filters === void 0 ? void 0 : filters.technicianId) ? { userId: filters.technicianId } : {})),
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
        return jobs;
    }
    static async findById(id, companyId) {
        const job = await prisma_1.prisma.job.findFirst({
            where: {
                id,
                companyId,
                isDeleted: false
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
        // Create job from estimate
        const job = await prisma_1.prisma.job.create({
            data: {
                title: estimate.title,
                description: estimate.description,
                status: client_1.JobStatus.Submitted,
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
        });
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
