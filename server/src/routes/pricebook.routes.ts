import { Router, RequestHandler, Request, Response } from 'express';
import * as pricebookController from '../controllers/pricebook.controller';
import { authenticateUser } from '../middleware/auth';
import { prisma } from '../config/prisma';

const router = Router();

// Debug endpoint - available without authentication
router.get('/debug', async (req: Request, res: Response) => {
  try {
    const items = await prisma.pricebookItem.findMany({
      include: { inventory: true }
    });
    res.json({ 
      count: items.length,
      items 
    });
  } catch (error) {
    console.error('Debug error:', error);
    res.status(500).json({ error: 'Error fetching pricebook items' });
  }
});

router.use(authenticateUser as RequestHandler); // Require authentication for all other pricebook routes

// Metadata routes
router.get('/metadata', pricebookController.getAllMetadata);
router.get('/metadata/categories', pricebookController.getCategories);
router.get('/metadata/types', pricebookController.getTypes);
router.get('/metadata/brands', pricebookController.getBrands);

// Main CRUD routes
router.get('/', pricebookController.listItems);
router.post('/', pricebookController.createItem);
router.get('/:id', pricebookController.getItem);
router.put('/:id', pricebookController.updateItem);
router.delete('/:id', pricebookController.deleteItem);

export default router;