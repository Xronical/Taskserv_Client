"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllMetadata = exports.getBrands = exports.getTypes = exports.getCategories = exports.deleteItem = exports.updateItem = exports.getItem = exports.createItem = exports.listItems = void 0;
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
const listItems = async (req, res) => {
    console.log('--- LISTING PRICEBOOK ITEMS ---');
    console.log('User company ID:', req.user.companyId);
    console.log('Query params:', req.query);
    try {
        const companyId = req.user.companyId;
        // Set caching headers to help with client-side caching
        res.setHeader('Cache-Control', 'private, max-age=60'); // Cache for 1 minute
        // Create a clean filters object
        const filters = {};
        // Only add specific filters if they're in the query
        if (req.query.type)
            filters.type = req.query.type;
        if (req.query.category)
            filters.category = req.query.category;
        if (req.query.search)
            filters.search = req.query.search;
        if (req.query.filterByType)
            filters.type = req.query.filterByType;
        // Only set isActive and isInventoried if they are explicitly provided in query
        if (req.query.isActive !== undefined) {
            filters.isActive = req.query.isActive === 'true';
        }
        if (req.query.isInventoried !== undefined) {
            filters.isInventoried = req.query.isInventoried === 'true';
        }
        if (req.query.isTaxable !== undefined) {
            filters.isTaxable = req.query.isTaxable === 'true';
        }
        // Add limit for performance - ensure it's a reasonable number (default 50, max 100)
        let limit = 50;
        if (req.query.limit) {
            const requestedLimit = parseInt(req.query.limit);
            limit = Math.min(Math.max(10, requestedLimit), 100); // Between 10 and 100
        }
        console.log('Filters:', filters, 'Limit:', limit);
        const items = await pricebookService.listItems(companyId, filters, limit);
        console.log(`Found ${items.length} pricebook items`);
        // Simplify response to reduce payload size
        const simplifiedItems = items.map((item) => ({
            id: item.id,
            name: item.name,
            description: item.description,
            price: item.price,
            cost: item.cost,
            type: item.type,
            category: item.category,
            brand: item.brand,
            modelNumber: item.modelNumber,
            isTaxable: item.isTaxable,
            isService: item.type === 'Service',
            inventory: item.inventory ? item.inventory.map((inv) => ({
                id: inv.id,
                quantity: inv.quantity
            })) : []
        }));
        res.json(simplifiedItems);
    }
    catch (error) {
        console.error('Error listing pricebook items:', error);
        res.status(500).json({ error: 'Failed to list pricebook items' });
    }
};
exports.listItems = listItems;
const createItem = async (req, res) => {
    try {
        const companyId = req.user.companyId;
        const validatedData = createPricebookItemSchema.parse(Object.assign(Object.assign({}, req.body), { companyId }));
        const item = await pricebookService.createItem(validatedData);
        // Add empty inventory array to item if it doesn't exist
        const itemWithInventory = Object.assign(Object.assign({}, item), { inventory: [] });
        res.status(201).json(itemWithInventory);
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
};
exports.createItem = createItem;
const getItem = async (req, res) => {
    try {
        const { id } = req.params;
        const companyId = req.user.companyId;
        if (!id || isNaN(Number(id))) {
            return res.status(400).json({ error: 'Invalid or missing id parameter' });
        }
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
};
exports.getItem = getItem;
const updateItem = async (req, res) => {
    try {
        const { id } = req.params;
        const companyId = req.user.companyId;
        if (!id || isNaN(Number(id))) {
            return res.status(400).json({ error: 'Invalid or missing id parameter' });
        }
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
};
exports.updateItem = updateItem;
const deleteItem = async (req, res) => {
    try {
        const { id } = req.params;
        const companyId = req.user.companyId;
        if (!id || isNaN(Number(id))) {
            return res.status(400).json({ error: 'Invalid or missing id parameter' });
        }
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
};
exports.deleteItem = deleteItem;
const getCategories = async (req, res) => {
    try {
        const companyId = req.user.companyId;
        const categories = await pricebookService.getCategories(companyId);
        res.json(categories);
    }
    catch (error) {
        console.error('Error getting categories:', error);
        res.status(500).json({ error: 'Failed to get categories' });
    }
};
exports.getCategories = getCategories;
const getTypes = async (req, res) => {
    try {
        const companyId = req.user.companyId;
        const types = await pricebookService.getTypes(companyId);
        res.json(types);
    }
    catch (error) {
        console.error('Error getting types:', error);
        res.status(500).json({ error: 'Failed to get types' });
    }
};
exports.getTypes = getTypes;
const getBrands = async (req, res) => {
    try {
        const companyId = req.user.companyId;
        const brands = await pricebookService.getBrands(companyId);
        res.json(brands);
    }
    catch (error) {
        console.error('Error getting brands:', error);
        res.status(500).json({ error: 'Failed to get brands' });
    }
};
exports.getBrands = getBrands;
const getAllMetadata = async (req, res) => {
    try {
        const companyId = req.user.companyId;
        // Get all metadata in parallel
        const [categories, types, brands] = await Promise.all([
            pricebookService.getCategories(companyId),
            pricebookService.getTypes(companyId),
            pricebookService.getBrands(companyId)
        ]);
        res.json({
            categories,
            types,
            brands
        });
    }
    catch (error) {
        console.error('Error getting all metadata:', error);
        res.status(500).json({ error: 'Failed to get metadata' });
    }
};
exports.getAllMetadata = getAllMetadata;
