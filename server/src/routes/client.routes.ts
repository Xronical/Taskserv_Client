import { Router, RequestHandler } from 'express';
import { ClientController } from '../controllers/client.controller';
import { authenticateUser } from '../middleware/auth';
import { auditLog } from '../middleware/auditLog';

const router = Router();

// Apply authentication middleware
router.use(authenticateUser as RequestHandler);

// Define routes 
router.post('/', auditLog('CLIENT_CREATED', 'Client'), ClientController.create as RequestHandler);
router.get('/', ClientController.findAll as RequestHandler);
router.get('/search', ClientController.search as RequestHandler);

// Client number-based routes (company-isolated numbering)
router.get('/number/:clientNumber', ClientController.getDetailsByClientNumber as RequestHandler);

// GET /api/clients/:id - fetch client details for details page
router.get('/:id', ClientController.getDetails as RequestHandler);
router.put('/:id', auditLog('CLIENT_UPDATED', 'Client'), ClientController.update as RequestHandler);
router.delete('/:id', auditLog('CLIENT_DELETED', 'Client'), ClientController.delete as RequestHandler);

export default router;
