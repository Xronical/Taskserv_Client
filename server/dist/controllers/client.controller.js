"use strict";
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ClientController = void 0;
const client_service_1 = require("../services/client.service");
const zod_1 = require("zod");
const prisma_1 = require("../config/prisma");
// Base schema for client data validation
const clientSchema = zod_1.z.object({
    name: zod_1.z.string().min(2, 'Name must be at least 2 characters'),
    email: zod_1.z.string().email('Invalid email address').optional(),
    phone: zod_1.z.string().optional(),
    address: zod_1.z.string().nullable().optional(),
    unit: zod_1.z.string().nullable().optional(),
    city: zod_1.z.string().nullable().optional(),
    state: zod_1.z.string().nullable().optional(),
    zipCode: zod_1.z.string().nullable().optional(),
    country: zod_1.z.string().nullable().optional(),
    notes: zod_1.z.string().nullable().optional(),
});
// Schema for tags
const tagsSchema = zod_1.z.object({
    tags: zod_1.z.array(zod_1.z.object({
        name: zod_1.z.string().min(1, 'Tag name is required'),
    })).optional(),
});
// Combined schema for client creation
const createClientSchema = clientSchema.merge(tagsSchema);
class ClientController {
}
exports.ClientController = ClientController;
_a = ClientController;
ClientController.create = async (req, res) => {
    var _b, _c, _d, _e, _f, _g, _h;
    try {
        if (!req.companyId) {
            console.error('Client creation failed - No company ID in request:', {
                userId: req.userId,
                headers: req.headers
            });
            return res.status(401).json({
                status: 'error',
                message: 'Unauthorized - Company context required'
            });
        }
        console.log('Creating client with company ID:', req.companyId);
        const validatedData = createClientSchema.parse(req.body);
        // Convert null values to undefined to match the service's expected types
        const clientData = Object.assign(Object.assign({}, validatedData), { address: (_b = validatedData.address) !== null && _b !== void 0 ? _b : undefined, unit: (_c = validatedData.unit) !== null && _c !== void 0 ? _c : undefined, city: (_d = validatedData.city) !== null && _d !== void 0 ? _d : undefined, state: (_e = validatedData.state) !== null && _e !== void 0 ? _e : undefined, zipCode: (_f = validatedData.zipCode) !== null && _f !== void 0 ? _f : undefined, country: (_g = validatedData.country) !== null && _g !== void 0 ? _g : undefined, notes: (_h = validatedData.notes) !== null && _h !== void 0 ? _h : undefined });
        const client = await client_service_1.ClientService.create(Object.assign(Object.assign({}, clientData), { company: {
                connect: { id: req.companyId }
            }, tags: validatedData.tags ? {
                create: validatedData.tags
            } : undefined }));
        res.status(201).json({
            status: 'success',
            data: client,
        });
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            return res.status(400).json({
                status: 'error',
                message: 'Validation failed',
                errors: error.errors
            });
        }
        console.error('Error creating client:', error);
        res.status(500).json({
            status: 'error',
            message: error instanceof Error ? error.message : 'Failed to create client'
        });
    }
};
ClientController.findAll = async (req, res) => {
    try {
        if (!req.companyId) {
            console.error('Company ID missing from request:', req.user);
            return res.status(401).json({
                status: 'error',
                message: 'Unauthorized - Company context required'
            });
        }
        console.log('Fetching clients for company:', req.companyId);
        const clients = await client_service_1.ClientService.findAll(req.companyId);
        res.json({
            status: 'success',
            data: clients,
        });
    }
    catch (error) {
        console.error('Error listing clients:', error);
        res.status(500).json({
            status: 'error',
            message: error instanceof Error ? error.message : 'Failed to list clients',
            details: process.env.NODE_ENV === 'development' ? error : undefined
        });
    }
};
ClientController.findById = async (req, res) => {
    try {
        if (!req.companyId) {
            return res.status(401).json({
                status: 'error',
                message: 'Unauthorized - Company context required'
            });
        }
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid client ID'
            });
        }
        const client = await client_service_1.ClientService.findById(id, req.companyId);
        if (!client) {
            return res.status(404).json({
                status: 'error',
                message: 'Client not found'
            });
        }
        res.json({
            status: 'success',
            data: client,
        });
    }
    catch (error) {
        console.error('Error fetching client:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to fetch client'
        });
    }
};
ClientController.update = async (req, res) => {
    var _b, _c, _d, _e, _f, _g, _h;
    try {
        if (!req.companyId) {
            return res.status(401).json({
                status: 'error',
                message: 'Unauthorized - Company context required'
            });
        }
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid client ID'
            });
        }
        const validatedData = createClientSchema.parse(req.body);
        // Convert null values to undefined to match the service's expected types
        const clientData = Object.assign(Object.assign({}, validatedData), { address: (_b = validatedData.address) !== null && _b !== void 0 ? _b : undefined, unit: (_c = validatedData.unit) !== null && _c !== void 0 ? _c : undefined, city: (_d = validatedData.city) !== null && _d !== void 0 ? _d : undefined, state: (_e = validatedData.state) !== null && _e !== void 0 ? _e : undefined, zipCode: (_f = validatedData.zipCode) !== null && _f !== void 0 ? _f : undefined, country: (_g = validatedData.country) !== null && _g !== void 0 ? _g : undefined, notes: (_h = validatedData.notes) !== null && _h !== void 0 ? _h : undefined });
        const client = await client_service_1.ClientService.update(id, req.companyId, Object.assign(Object.assign({}, clientData), { tags: validatedData.tags ? {
                create: validatedData.tags
            } : undefined }));
        res.json({
            status: 'success',
            data: client,
        });
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            return res.status(400).json({
                status: 'error',
                message: 'Validation failed',
                errors: error.errors
            });
        }
        console.error('Error updating client:', error);
        const message = error instanceof Error ? error.message : 'Failed to update client';
        const status = message.includes('not found') ? 404 : 500;
        res.status(status).json({
            status: 'error',
            message
        });
    }
};
ClientController.delete = async (req, res) => {
    try {
        if (!req.companyId) {
            console.error('Delete client failed - No company ID in request:', {
                userId: req.userId,
                headers: req.headers
            });
            return res.status(401).json({
                status: 'error',
                message: 'Unauthorized - Company context required'
            });
        }
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid client ID'
            });
        }
        console.log(`Attempting to delete client ID: ${id} for company ID: ${req.companyId}`);
        await client_service_1.ClientService.delete(id, req.companyId);
        console.log(`Successfully deleted client ID: ${id}`);
        res.json({
            status: 'success',
            message: 'Client deleted successfully'
        });
    }
    catch (error) {
        console.error('Error deleting client:', error);
        const message = error instanceof Error ? error.message : 'Failed to delete client';
        const status = message.includes('not found') ? 404 : 500;
        res.status(status).json({
            status: 'error',
            message
        });
    }
};
ClientController.search = async (req, res) => {
    try {
        if (!req.companyId) {
            return res.status(401).json({
                status: 'error',
                message: 'Unauthorized - Company context required'
            });
        }
        const query = req.query.q;
        if (!query) {
            return res.status(400).json({
                status: 'error',
                message: 'Search query is required'
            });
        }
        const clients = await client_service_1.ClientService.search(req.companyId, query);
        res.json({
            status: 'success',
            data: clients
        });
    }
    catch (error) {
        console.error('Error searching clients:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to search clients'
        });
    }
};
ClientController.getDetails = async (req, res) => {
    try {
        if (!req.companyId) {
            return res.status(401).json({
                status: 'error',
                message: 'Unauthorized - Company context required'
            });
        }
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid client ID'
            });
        }
        const client = await prisma_1.prisma.client.findUnique({
            where: { id },
            include: {
                tags: true,
                jobs: {
                    where: { isDeleted: false },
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
                    orderBy: { createdAt: 'desc' },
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
            },
        });
        if (!client) {
            return res.status(404).json({
                status: 'error',
                message: 'Client not found'
            });
        }
        // Calculate client stats
        const stats = {
            pastDue: client.invoices.reduce((sum, inv) => sum + (inv.balance || 0), 0),
            due: client.invoices.reduce((sum, inv) => sum + (inv.total || 0), 0),
            totalRevenue: client.invoices.reduce((sum, inv) => sum + ((inv.total || 0) - (inv.balance || 0)), 0),
            estimates: client.estimates.length
        };
        const responseData = Object.assign(Object.assign({}, client), { stats, 
            // Remove circular references
            jobs: client.jobs.map(job => (Object.assign(Object.assign({}, job), { 
                // Don't include client reference in jobs
                client: {
                    id: client.id,
                    name: client.name,
                    phone: client.phone,
                    email: client.email,
                    address: client.address
                } }))) });
        res.json({
            status: 'success',
            data: responseData
        });
    }
    catch (error) {
        console.error('Error fetching client details:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to fetch client details',
            details: process.env.NODE_ENV === 'development' ? error : undefined
        });
    }
};
ClientController.getDetailsByClientNumber = async (req, res) => {
    try {
        if (!req.companyId) {
            return res.status(401).json({
                status: 'error',
                message: 'Unauthorized - Company context required'
            });
        }
        const clientNumber = parseInt(req.params.clientNumber);
        if (isNaN(clientNumber)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid client number'
            });
        }
        const client = await client_service_1.ClientService.findByClientNumber(clientNumber, req.companyId);
        if (!client) {
            return res.status(404).json({
                status: 'error',
                message: 'Client not found'
            });
        }
        res.json({
            status: 'success',
            data: client,
        });
    }
    catch (error) {
        console.error('Error fetching client by number:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to fetch client'
        });
    }
};
