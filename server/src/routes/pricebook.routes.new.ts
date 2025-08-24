import { Router, RequestHandler } from 'express';
import PricebookController from '../controllers/pricebook.controller';
import { authenticateUser } from '../middleware/auth';

const router = Router();
const controller = new PricebookController();

// router.use(authenticateUser as RequestHandler); // Require authentication for all pricebook routes

// Main CRUD routes
router.get('/', controller.listItems);
router.post('/', controller.createItem);
router.get('/:id', controller.getItem);
router.put('/:id', controller.updateItem);
router.delete('/:id', controller.deleteItem);

// Metadata routes
router.get('/metadata/categories', controller.getCategories);
router.get('/metadata/types', controller.getTypes);
router.get('/metadata/brands', controller.getBrands);

export default router;
