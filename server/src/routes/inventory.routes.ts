import { Router, RequestHandler } from 'express';
import { InventoryController } from '../controllers/inventory.controller';
import { authenticateUser } from '../middleware/auth';

const router = Router();
const controller = new InventoryController();

router.use(authenticateUser as RequestHandler); // Require authentication for all inventory routes

router.get('/', controller.listItems);
router.post('/', controller.createItem);
router.put('/:id', controller.updateItem);

export default router;
