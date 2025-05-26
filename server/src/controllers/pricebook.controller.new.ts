import { Request, Response } from 'express';
import { PricebookService } from '../services/pricebook.service';
import { z } from 'zod';
import { Role } from '@prisma/client';

interface AuthenticatedUser {
  name: string;
  id: number;
  email: string;
  password: string;
  role: Role;
  isActive: boolean;
  companyId: number;
  createdAt: Date;
  updatedAt: Date;
}

interface AuthenticatedRequest extends Omit<Request, 'user'> {
  user: AuthenticatedUser;
}

const pricebookService = new PricebookService();

const createPricebookItemSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().nullable(),
  price: z.number().nonnegative("Price must be zero or positive"),
  cost: z.number().nonnegative("Cost must be zero or positive").default(0),
  type: z.string().min(1, "Type is required"),
  category: z.string().nullable(),
  modelNumber: z.string().nullable(),
  brand: z.string().nullable(),
  isBookable: z.boolean().default(false),
  isInventoried: z.boolean().default(false),
  isTaxable: z.boolean().default(true),
  isActive: z.boolean().default(true),
  companyId: z.number()
});

type CreatePricebookItemInput = z.infer<typeof createPricebookItemSchema>;

const updatePricebookItemSchema = createPricebookItemSchema.partial().extend({
  id: z.number()
});

const queryParamsSchema = z.object({
  type: z.string().optional(),
  category: z.string().optional(),
  isActive: z.enum(['true', 'false']).optional().transform(v => v === 'true'),
  isInventoried: z.enum(['true', 'false']).optional().transform(v => v === 'true'),
  search: z.string().optional(),
});

export class PricebookController {
  // List pricebook items with optional filters
  async listItems(req: AuthenticatedRequest, res: Response) {
    try {
      const companyId = req.user.companyId;
      
      // Parse and validate query parameters
      const queryResult = queryParamsSchema.safeParse(req.query);
      const filters = queryResult.success ? queryResult.data : {};
      
      const items = await pricebookService.listItems(companyId, filters);
      res.json(items);
    } catch (error) {
      console.error('Error listing pricebook items:', error);
      res.status(500).json({ error: 'Failed to list pricebook items' });
    }
  }

  // Create a new pricebook item
  async createItem(req: AuthenticatedRequest, res: Response) {
    try {
      const companyId = req.user.companyId;
      const validatedData = createPricebookItemSchema.parse({
        ...req.body,
        companyId
      });

      const item = await pricebookService.createItem(validatedData);
      res.status(201).json(item);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        console.error('Error creating pricebook item:', error);
        res.status(500).json({ error: 'Failed to create pricebook item' });
      }
    }
  }

  // Get a single pricebook item by ID
  async getItem(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const companyId = req.user.companyId;
      
      const item = await pricebookService.findById(Number(id), companyId);
      
      if (!item) {
        return res.status(404).json({ error: 'Pricebook item not found' });
      }
      
      res.json(item);
    } catch (error) {
      console.error('Error getting pricebook item:', error);
      res.status(500).json({ error: 'Failed to get pricebook item' });
    }
  }

  // Update an existing pricebook item
  async updateItem(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const companyId = req.user.companyId;
      
      // First check if the item exists and belongs to the company
      const existingItem = await pricebookService.findById(Number(id), companyId);
      
      if (!existingItem) {
        return res.status(404).json({ error: 'Pricebook item not found' });
      }
      
      const validatedData = updatePricebookItemSchema.parse({
        ...req.body,
        id: Number(id)
      });
      
      const updatedItem = await pricebookService.updateItem(validatedData);
      res.json(updatedItem);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        console.error('Error updating pricebook item:', error);
        res.status(500).json({ error: 'Failed to update pricebook item' });
      }
    }
  }

  // Delete a pricebook item
  async deleteItem(req: AuthenticatedRequest, res: Response) {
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
    } catch (error) {
      console.error('Error deleting pricebook item:', error);
      res.status(500).json({ error: 'Failed to delete pricebook item' });
    }
  }

  // Get all unique categories
  async getCategories(req: AuthenticatedRequest, res: Response) {
    try {
      const companyId = req.user.companyId;
      const categories = await pricebookService.getCategories(companyId);
      res.json(categories);
    } catch (error) {
      console.error('Error getting categories:', error);
      res.status(500).json({ error: 'Failed to get categories' });
    }
  }

  // Get all unique types
  async getTypes(req: AuthenticatedRequest, res: Response) {
    try {
      const companyId = req.user.companyId;
      const types = await pricebookService.getTypes(companyId);
      res.json(types);
    } catch (error) {
      console.error('Error getting types:', error);
      res.status(500).json({ error: 'Failed to get types' });
    }
  }

  // Get all unique brands
  async getBrands(req: AuthenticatedRequest, res: Response) {
    try {
      const companyId = req.user.companyId;
      const brands = await pricebookService.getBrands(companyId);
      res.json(brands);
    } catch (error) {
      console.error('Error getting brands:', error);
      res.status(500).json({ error: 'Failed to get brands' });
    }
  }
}
