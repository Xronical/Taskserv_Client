"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LeadController = void 0;
const zod_1 = require("zod");
const lead_service_1 = require("../services/lead.service");
const leadSchema = zod_1.z.object({
    name: zod_1.z.string().min(2),
    email: zod_1.z.string().email().optional(),
    phone: zod_1.z.string().optional(), status: zod_1.z.enum(['New', 'Contacted', 'Qualified', 'Proposal', 'Negotiation', 'Converted', 'Lost']).optional(),
    source: zod_1.z.enum(['Website', 'Referral', 'Advertisement', 'Social', 'Email', 'Phone', 'Other']).optional(),
    clientId: zod_1.z.number().optional()
});
class LeadController {
    static async create(req, res) {
        try {
            const validatedData = leadSchema.safeParse(req.body);
            if (!validatedData.success) {
                return res.status(400).json({ errors: validatedData.error.errors });
            }
            const lead = await lead_service_1.LeadService.create(Object.assign(Object.assign({}, validatedData.data), { status: 'New', company: { connect: { id: req.companyId } } }));
            res.status(201).json(lead);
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
            const leads = await lead_service_1.LeadService.findAll(req.companyId);
            res.json(leads);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(500).json({ message });
        }
    }
    static async findById(req, res) {
        try {
            const lead = await lead_service_1.LeadService.findById(parseInt(req.params.id), req.companyId);
            if (!lead) {
                return res.status(404).json({ message: 'Lead not found' });
            }
            res.json(lead);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(500).json({ message });
        }
    }
    static async update(req, res) {
        try {
            const validatedData = leadSchema.partial().parse(req.body);
            const lead = await lead_service_1.LeadService.update(parseInt(req.params.id), req.companyId, Object.assign(Object.assign({}, validatedData), (validatedData.clientId ? { client: { connect: { id: validatedData.clientId } } } : {})));
            res.json(lead);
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
            await lead_service_1.LeadService.delete(parseInt(req.params.id), req.companyId);
            res.status(204).send();
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(500).json({ message });
        }
    }
    static async convertToClient(req, res) {
        try {
            const result = await lead_service_1.LeadService.convertToClient(parseInt(req.params.id), req.companyId);
            res.json(result);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(400).json({ message });
        }
    }
    static async convertToJob(req, res) {
        try {
            const convertSchema = zod_1.z.object({
                title: zod_1.z.string().min(2),
                description: zod_1.z.string().optional(),
                assignedToId: zod_1.z.number().optional()
            });
            const validatedData = convertSchema.safeParse(req.body);
            if (!validatedData.success) {
                return res.status(400).json({ errors: validatedData.error.errors });
            }
            const result = await lead_service_1.LeadService.convertToJob(parseInt(req.params.id), req.companyId, validatedData.data);
            res.json(result);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(400).json({ message });
        }
    }
}
exports.LeadController = LeadController;
