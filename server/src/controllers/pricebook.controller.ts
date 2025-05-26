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

export const listItems = async (req: AuthenticatedRequest, res: Response) => {
  console.log('--- LISTING PRICEBOOK ITEMS ---');
  console.log('User company ID:', req.user.companyId);
  console.log('Query params:', req.query);
  
  try {
    const companyId = req.user.companyId;
    
    // Set caching headers to help with client-side caching
    res.setHeader('Cache-Control', 'private, max-age=60'); // Cache for 1 minute
    
    // Create a clean filters object
    const filters: any = {};
    
    // Only add specific filters if they're in the query
    if (req.query.type) filters.type = req.query.type;
    if (req.query.category) filters.category = req.query.category;
    if (req.query.search) filters.search = req.query.search;
    if (req.query.filterByType) filters.type = req.query.filterByType;
    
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
      const requestedLimit = parseInt(req.query.limit as string);
      limit = Math.min(Math.max(10, requestedLimit), 100); // Between 10 and 100
    }
    
    console.log('Filters:', filters, 'Limit:', limit);
    
    const items = await pricebookService.listItems(companyId, filters, limit);
    console.log(`Found ${items.length} pricebook items`);
    
    // Simplify response to reduce payload size
    const simplifiedItems = items.map((item: any) => ({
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
      inventory: item.inventory ? item.inventory.map((inv: any) => ({
        id: inv.id,
        quantity: inv.quantity
      })) : []
    }));
    
    res.json(simplifiedItems);
  } catch (error) {
    console.error('Error listing pricebook items:', error);
    res.status(500).json({ error: 'Failed to list pricebook items' });
  }
};

export const createItem = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const companyId = req.user.companyId;
    const validatedData = createPricebookItemSchema.parse({
      ...req.body,
      companyId
    });

    const item = await pricebookService.createItem(validatedData);
    
    // Add empty inventory array to item if it doesn't exist
    const itemWithInventory = {
      ...item,
      inventory: []
    };
    
    res.status(201).json(itemWithInventory);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors });
    } else {
      console.error('Error creating pricebook item:', error);
      res.status(500).json({ error: 'Failed to create pricebook item' });
    }
  }
};

export const getItem = async (req: AuthenticatedRequest, res: Response) => {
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
  } catch (error) {
    console.error('Error getting pricebook item:', error);
    res.status(500).json({ error: 'Failed to get pricebook item' });
  }
};

export const updateItem = async (req: AuthenticatedRequest, res: Response) => {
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
};

export const deleteItem = async (req: AuthenticatedRequest, res: Response) => {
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
  } catch (error) {
    console.error('Error deleting pricebook item:', error);
    res.status(500).json({ error: 'Failed to delete pricebook item' });
  }
};

export const getCategories = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const companyId = req.user.companyId;
    const categories = await pricebookService.getCategories(companyId);
    res.json(categories);
  } catch (error) {
    console.error('Error getting categories:', error);
    res.status(500).json({ error: 'Failed to get categories' });
  }
};

export const getTypes = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const companyId = req.user.companyId;
    const types = await pricebookService.getTypes(companyId);
    res.json(types);
  } catch (error) {
    console.error('Error getting types:', error);
    res.status(500).json({ error: 'Failed to get types' });
  }
};

export const getBrands = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const companyId = req.user.companyId;
    const brands = await pricebookService.getBrands(companyId);
    res.json(brands);
  } catch (error) {
    console.error('Error getting brands:', error);
    res.status(500).json({ error: 'Failed to get brands' });
  }
};

export const getAllMetadata = async (req: AuthenticatedRequest, res: Response) => {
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
  } catch (error) {
    console.error('Error getting all metadata:', error);
    res.status(500).json({ error: 'Failed to get metadata' });
  }
};