"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InventoryController = void 0;
const inventory_service_1 = require("../services/inventory.service");
const zod_1 = require("zod");
const inventoryService = new inventory_service_1.InventoryService();
const createInventoryItemSchema = zod_1.z.object({
    name: zod_1.z.string().min(1),
    description: zod_1.z.string().optional(),
    sku: zod_1.z.string().optional(),
    quantity: zod_1.z.number().int().min(0),
    minQuantity: zod_1.z.number().int().min(0).optional(),
    cost: zod_1.z.number().positive().optional(),
    companyId: zod_1.z.number()
});
class InventoryController {
    async listItems(req, res) {
        try {
            const companyId = parseInt(req.user.companyId);
            const items = await inventoryService.listItems(companyId);
            res.json(items);
        }
        catch (error) {
            console.error('Error listing inventory items:', error);
            res.status(500).json({ error: 'Failed to list inventory items' });
        }
    }
    async updateItem(req, res) {
        try {
            const companyId = parseInt(req.user.companyId);
            const itemId = parseInt(req.params.id);
            // Verify item belongs to company
            const existingItem = await inventoryService.findById(itemId, companyId);
            if (!existingItem) {
                return res.status(404).json({ error: 'Item not found' });
            }
            const updatedItem = await inventoryService.updateItem(itemId, req.body);
            res.json(updatedItem);
        }
        catch (error) {
            console.error('Error updating inventory item:', error);
            res.status(500).json({ error: 'Failed to update inventory item' });
        }
    }
    async createItem(req, res) {
        try {
            const companyId = parseInt(req.user.companyId);
            const validatedData = createInventoryItemSchema.parse(Object.assign(Object.assign({}, req.body), { companyId }));
            const item = await inventoryService.createItem(validatedData);
            res.status(201).json(item);
        }
        catch (error) {
            if (error instanceof zod_1.z.ZodError) {
                res.status(400).json({ error: error.errors });
            }
            else {
                console.error('Error creating inventory item:', error);
                res.status(500).json({ error: 'Failed to create inventory item' });
            }
        }
    }
}
exports.InventoryController = InventoryController;
