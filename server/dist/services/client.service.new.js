"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ClientService = void 0;
const prisma_1 = require("../config/prisma");
class ClientService {
    static async findAll(companyId) {
        try {
            console.log('ClientService.findAll called with companyId:', companyId);
            return await prisma_1.prisma.client.findMany({
                where: {
                    companyId,
                },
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
                    country: true,
                    notes: true,
                    companyId: true,
                    createdAt: true,
                    updatedAt: true,
                    isDeleted: true,
                    jobs: {
                        where: {
                            isDeleted: false,
                        },
                        select: {
                            id: true,
                            title: true,
                            description: true,
                            status: true,
                            scheduledAt: true,
                            jobType: {
                                select: {
                                    id: true,
                                    name: true,
                                },
                            },
                            createdAt: true,
                        },
                        orderBy: {
                            createdAt: 'desc',
                        },
                    },
                    invoices: {
                        select: {
                            id: true,
                            total: true,
                            balance: true,
                            status: true,
                            issuedAt: true
                        }
                    },
                },
                orderBy: {
                    createdAt: 'desc',
                },
            });
        }
        catch (error) {
            console.error('Database error in ClientService.findAll:', error);
            throw error;
        }
    }
    static async findById(id, companyId) {
        const client = await prisma_1.prisma.client.findFirst({
            where: {
                id,
                companyId,
            },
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
                country: true,
                notes: true,
                companyId: true,
                createdAt: true,
                updatedAt: true,
                isDeleted: true,
                tags: {
                    select: {
                        id: true,
                        name: true
                    }
                },
                jobs: {
                    where: {
                        isDeleted: false,
                    },
                    select: {
                        id: true,
                        title: true,
                        description: true,
                        status: true,
                        scheduledAt: true,
                        endTime: true,
                        jobContactName: true,
                        jobContactPhone: true,
                        jobAddress: true,
                        jobType: {
                            select: {
                                id: true,
                                name: true
                            }
                        },
                        createdAt: true
                    },
                    orderBy: {
                        createdAt: 'desc'
                    }
                },
                estimates: {
                    select: {
                        id: true,
                        title: true,
                        status: true,
                        total: true,
                        createdAt: true
                    }
                },
                invoices: {
                    select: {
                        id: true,
                        total: true,
                        balance: true,
                        status: true,
                        issuedAt: true
                    }
                }
            }
        });
        if (client) {
            // Add minimal client info to jobs to prevent circular references
            const jobsWithClientInfo = client.jobs.map(job => (Object.assign(Object.assign({}, job), { client: {
                    id: client.id,
                    name: client.name,
                    phone: client.phone,
                    email: client.email,
                    address: client.address
                } })));
            // Calculate stats
            const stats = {
                pastDue: (client.invoices || []).reduce((sum, inv) => sum + (inv.balance || 0), 0),
                due: (client.invoices || []).reduce((sum, inv) => sum + (inv.total || 0), 0),
                totalRevenue: (client.invoices || []).reduce((sum, inv) => sum + ((inv.total || 0) - (inv.balance || 0)), 0),
                estimates: (client.estimates || []).length
            };
            return Object.assign(Object.assign({}, client), { jobs: jobsWithClientInfo, stats });
        }
        return client;
    }
    static async create(data) {
        const clientData = Object.assign(Object.assign({}, data), { createdAt: new Date(), updatedAt: new Date() });
        return prisma_1.prisma.client.create({
            data: Object.assign({}, clientData),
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
                country: true,
                notes: true,
                companyId: true,
                createdAt: true,
                updatedAt: true,
                isDeleted: true,
                tags: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            }
        });
    }
    static async update(id, companyId, data) {
        var _a;
        // First verify the client belongs to the company
        const existingClient = await this.findById(id, companyId);
        if (!existingClient) {
            throw new Error('Client not found or belongs to another company');
        }
        // Delete existing tags if new ones are provided
        if ((_a = data.tags) === null || _a === void 0 ? void 0 : _a.create) {
            await prisma_1.prisma.clientTag.deleteMany({
                where: { clientId: id },
            });
        }
        const clientData = Object.assign(Object.assign({}, data), { updatedAt: new Date(), tags: data.tags });
        return prisma_1.prisma.client.update({
            where: { id },
            data: clientData,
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
                country: true,
                notes: true,
                companyId: true,
                createdAt: true,
                updatedAt: true,
                isDeleted: true,
                tags: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            }
        });
    }
    static async delete(id, companyId) {
        // First verify the client belongs to the company
        console.log(`Verifying client ID ${id} for company ID ${companyId}`);
        const existingClient = await this.findById(id, companyId);
        if (!existingClient) {
            console.error(`Client ID ${id} not found or doesn't belong to company ID ${companyId}`);
            throw new Error('Client not found or belongs to another company');
        }
        console.log(`Client found, proceeding with deletion: ${JSON.stringify({
            id: existingClient.id,
            name: existingClient.name,
            companyId: existingClient.companyId,
        })}`);
        try {
            // Soft delete the client and related jobs
            return await prisma_1.prisma.client.update({
                where: { id },
                data: {
                    isDeleted: true,
                    updatedAt: new Date(),
                    jobs: {
                        updateMany: {
                            where: { isDeleted: false },
                            data: { isDeleted: true },
                        },
                    },
                },
                select: {
                    id: true,
                    name: true,
                    isDeleted: true,
                    updatedAt: true
                }
            });
        }
        catch (error) {
            console.error(`Error during client deletion:`, error);
            throw error;
        }
    }
    static async search(companyId, query) {
        return prisma_1.prisma.client.findMany({
            where: {
                companyId,
                OR: [
                    { name: { contains: query, mode: 'insensitive' } },
                    { email: { contains: query, mode: 'insensitive' } },
                    { phone: { contains: query, mode: 'insensitive' } },
                    { address: { contains: query, mode: 'insensitive' } },
                    { notes: { contains: query, mode: 'insensitive' } },
                ],
            },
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
                country: true,
                notes: true,
                companyId: true,
                createdAt: true,
                updatedAt: true,
                isDeleted: true,
                tags: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            },
            orderBy: {
                createdAt: 'desc',
            },
        });
    }
}
exports.ClientService = ClientService;
