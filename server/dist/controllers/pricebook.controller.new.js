"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PricebookController = void 0;
const pricebook_service_1 = require("../services/pricebook.service");
const zod_1 = require("zod");
const pricebookService = new pricebook_service_1.PricebookService();
const createPricebookItemSchema = zod_1.z.object({
    name: zod_1.z.string().min(1, "Name is required"),
    description: zod_1.z.string().nullable(),
    price: zod_1.z.number().nonnegative("Price must be zero or positive"),
    cost: zod_1.z.number().nonnegative("Cost must be zero or positive").default(0),
    type: zod_1.z.string().min(1, "Type is required"),
    category: zod_1.z.string().nullable(),
    modelNumber: zod_1.z.string().nullable(),
    brand: zod_1.z.string().nullable(),
    isBookable: zod_1.z.boolean().default(false),
    isInventoried: zod_1.z.boolean().default(false),
    isTaxable: zod_1.z.boolean().default(true),
    isActive: zod_1.z.boolean().default(true),
    companyId: zod_1.z.number()
});
const updatePricebookItemSchema = createPricebookItemSchema.partial().extend({
    id: zod_1.z.number()
});
const queryParamsSchema = zod_1.z.object({
    type: zod_1.z.string().optional(),
    category: zod_1.z.string().optional(),
    isActive: zod_1.z.enum(['true', 'false']).optional().transform(v => v === 'true'),
    isInventoried: zod_1.z.enum(['true', 'false']).optional().transform(v => v === 'true'),
    search: zod_1.z.string().optional(),
});
class PricebookController {
    // List pricebook items with optional filters
    async listItems(req, res) {
        try {
            const companyId = req.user.companyId;
            // Parse and validate query parameters
            const queryResult = queryParamsSchema.safeParse(req.query);
            const filters = queryResult.success ? queryResult.data : {};
            const items = await pricebookService.listItems(companyId, filters);
            res.json(items);
        }
        catch (error) {
            console.error('Error listing pricebook items:', error);
            res.status(500).json({ error: 'Failed to list pricebook items' });
        }
    }
    // Create a new pricebook item
    async createItem(req, res) {
        try {
            const companyId = req.user.companyId;
            const validatedData = createPricebookItemSchema.parse(Object.assign(Object.assign({}, req.body), { companyId }));
            const item = await pricebookService.createItem(validatedData);
            res.status(201).json(item);
        }
        catch (error) {
            if (error instanceof zod_1.z.ZodError) {
                res.status(400).json({ error: error.errors });
            }
            else {
                console.error('Error creating pricebook item:', error);
                res.status(500).json({ error: 'Failed to create pricebook item' });
            }
        }
    }
    // Get a single pricebook item by ID
    async getItem(req, res) {
        try {
            const { id } = req.params;
            const companyId = req.user.companyId;
            const item = await pricebookService.findById(Number(id), companyId);
            if (!item) {
                return res.status(404).json({ error: 'Pricebook item not found' });
            }
            res.json(item);
        }
        catch (error) {
            console.error('Error getting pricebook item:', error);
            res.status(500).json({ error: 'Failed to get pricebook item' });
        }
    }
    // Update an existing pricebook item
    async updateItem(req, res) {
        try {
            const { id } = req.params;
            const companyId = req.user.companyId;
            // First check if the item exists and belongs to the company
            const existingItem = await pricebookService.findById(Number(id), companyId);
            if (!existingItem) {
                return res.status(404).json({ error: 'Pricebook item not found' });
            }
            const validatedData = updatePricebookItemSchema.parse(Object.assign(Object.assign({}, req.body), { id: Number(id) }));
            const updatedItem = await pricebookService.updateItem(validatedData);
            res.json(updatedItem);
        }
        catch (error) {
            if (error instanceof zod_1.z.ZodError) {
                res.status(400).json({ error: error.errors });
            }
            else {
                console.error('Error updating pricebook item:', error);
                res.status(500).json({ error: 'Failed to update pricebook item' });
            }
        }
    }
    // Delete a pricebook item
    async deleteItem(req, res) {
        try {
            const { id } = req.params;
            const companyId = req.user.companyId;
            // First check if the item exists and belongs to the company
            const existingItem = await pricebookService.findById(Number(id), companyId);
            if (!existingItem) {
                return res.status(404).json({ error: 'Pricebook item not found' });
            }
            await pricebookService.deleteItem(Number(id));
            res.status(204).send();
        }
        catch (error) {
            console.error('Error deleting pricebook item:', error);
            res.status(500).json({ error: 'Failed to delete pricebook item' });
        }
    }
    // Get all unique categories
    async getCategories(req, res) {
        try {
            const companyId = req.user.companyId;
            const categories = await pricebookService.getCategories(companyId);
            res.json(categories);
        }
        catch (error) {
            console.error('Error getting categories:', error);
            res.status(500).json({ error: 'Failed to get categories' });
        }
    }
    // Get all unique types
    async getTypes(req, res) {
        try {
            const companyId = req.user.companyId;
            const types = await pricebookService.getTypes(companyId);
            res.json(types);
        }
        catch (error) {
            console.error('Error getting types:', error);
            res.status(500).json({ error: 'Failed to get types' });
        }
    }
    // Get all unique brands
    async getBrands(req, res) {
        try {
            const companyId = req.user.companyId;
            const brands = await pricebookService.getBrands(companyId);
            res.json(brands);
        }
        catch (error) {
            console.error('Error getting brands:', error);
            res.status(500).json({ error: 'Failed to get brands' });
        }
    }
}
exports.PricebookController = PricebookController;
