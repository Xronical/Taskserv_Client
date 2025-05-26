import { Router, RequestHandler } from 'express';
import { ClientController } from '../controllers/client.controller';
import { authenticateUser } from '../middleware/auth';

const router = Router();

// Apply authentication middleware
router.use(authenticateUser as RequestHandler);

// Define routes 
router.post('/', ClientController.create as RequestHandler);
router.get('/', ClientController.findAll as RequestHandler);
router.get('/search', ClientController.search as RequestHandler);
// GET /api/clients/:id - fetch client details for details page
router.get('/:id', ClientController.getDetails);
router.put('/:id', ClientController.update as RequestHandler);
router.delete('/:id', ClientController.delete as RequestHandler);

export default router;
