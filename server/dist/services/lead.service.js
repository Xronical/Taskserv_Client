"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LeadService = void 0;
const prisma_1 = require("../config/prisma");
class LeadService {
    static async create(data) {
        return prisma_1.prisma.lead.create({
            data,
            include: {
                tasks: true,
                jobs: true,
                client: true
            }
        });
    }
    static async findAll(companyId) {
        return prisma_1.prisma.lead.findMany({
            where: { companyId },
            include: {
                tasks: true,
                jobs: true,
                client: true
            }
        });
    }
    static async findById(id, companyId) {
        return prisma_1.prisma.lead.findFirst({
            where: {
                id,
                companyId
            },
            include: {
                tasks: true,
                jobs: true,
                client: true
            }
        });
    }
    static async update(id, companyId, data) {
        // First verify lead exists and belongs to company
        const lead = await prisma_1.prisma.lead.findFirst({
            where: { id, companyId }
        });
        if (!lead) {
            throw new Error('Lead not found');
        }
        return prisma_1.prisma.lead.update({
            where: { id },
            data,
            include: {
                tasks: true,
                jobs: true,
                client: true
            }
        });
    }
    static async delete(id, companyId) {
        // First verify lead exists and belongs to company
        const lead = await prisma_1.prisma.lead.findFirst({
            where: { id, companyId }
        });
        if (!lead) {
            throw new Error('Lead not found');
        }
        return prisma_1.prisma.lead.delete({
            where: { id }
        });
    }
    static async convertToClient(id, companyId) {
        const lead = await prisma_1.prisma.lead.findFirst({
            where: {
                id,
                companyId
            },
            include: {
                client: true
            }
        });
        if (!lead) {
            throw new Error('Lead not found');
        }
        if (lead.clientId) {
            throw new Error('Lead is already converted to client');
        }
        const client = await prisma_1.prisma.client.create({
            data: {
                name: lead.name,
                email: lead.email,
                phone: lead.phone,
                company: { connect: { id: lead.companyId } }
            }
        });
        const updatedLead = await prisma_1.prisma.lead.update({
            where: { id },
            data: {
                client: { connect: { id: client.id } },
                status: 'Converted'
            },
            include: {
                client: true
            }
        });
        return { lead: updatedLead, client };
    }
    static async convertToJob(id, companyId, data) {
        const lead = await prisma_1.prisma.lead.findFirst({
            where: {
                id,
                companyId
            },
            include: {
                client: true
            }
        });
        if (!lead) {
            throw new Error('Lead not found');
        }
        // Create client first if not exists
        let clientId = lead.clientId;
        if (!clientId) {
            const client = await prisma_1.prisma.client.create({
                data: {
                    name: lead.name,
                    email: lead.email,
                    phone: lead.phone,
                    company: { connect: { id: companyId } }
                }
            });
            clientId = client.id;
        }
        const job = await prisma_1.prisma.job.create({
            data: Object.assign(Object.assign({ title: data.title, description: data.description, client: { connect: { id: clientId } }, company: { connect: { id: companyId } } }, (data.assignedToId ? { user: { connect: { id: data.assignedToId } } } : {})), { status: 'Unscheduled' })
        });
        const updatedLead = await prisma_1.prisma.lead.update({
            where: { id },
            data: {
                status: 'Converted',
                jobs: { connect: { id: job.id } },
                client: { connect: { id: clientId } }
            },
            include: {
                client: true,
                jobs: true
            }
        });
        return { lead: updatedLead, job };
    }
}
exports.LeadService = LeadService;
