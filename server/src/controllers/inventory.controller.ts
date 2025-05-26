import { Request, Response } from 'express';
import { InventoryService } from '../services/inventory.service';
import { z } from 'zod';

const inventoryService = new InventoryService();

const createInventoryItemSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  sku: z.string().optional(),
  quantity: z.number().int().min(0),
  minQuantity: z.number().int().min(0).optional(),
  cost: z.number().positive().optional(),
  companyId: z.number()
});

export class InventoryController {
  async listItems(req: Request, res: Response) {
    try {
      const companyId = parseInt(req.user.companyId);
      const items = await inventoryService.listItems(companyId);
      res.json(items);
    } catch (error) {
      console.error('Error listing inventory items:', error);
      res.status(500).json({ error: 'Failed to list inventory items' });
    }
  }

  async updateItem(req: Request, res: Response) {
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
    } catch (error) {
      console.error('Error updating inventory item:', error);
      res.status(500).json({ error: 'Failed to update inventory item' });
    }
  }

  async createItem(req: Request, res: Response) {
    try {
      const companyId = parseInt(req.user.companyId);
      const validatedData = createInventoryItemSchema.parse({
        ...req.body,
        companyId
      });

      const item = await inventoryService.createItem(validatedData);
      res.status(201).json(item);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        console.error('Error creating inventory item:', error);
        res.status(500).json({ error: 'Failed to create inventory item' });
      }
    }
  }
}
