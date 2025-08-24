import { Router, RequestHandler } from 'express';
import { EstimateController } from '../controllers/estimate.controller';
import { authenticateUser } from '../middleware/auth';

const router = Router();

// Apply authentication to all routes
router.use(authenticateUser as RequestHandler);

// CRUD routes
router.post('/', EstimateController.create as RequestHandler);
router.get('/', EstimateController.findAll as RequestHandler);
router.get('/:id', EstimateController.findById as RequestHandler);
router.put('/:id', EstimateController.update as RequestHandler);
router.patch('/:id/status', EstimateController.updateStatus as RequestHandler);
router.delete('/:id', EstimateController.delete as RequestHandler);

// Additional routes
router.post('/:id/convert', EstimateController.convertToJob as RequestHandler);
router.get('/pricebook', EstimateController.getAvailablePricebookItems as RequestHandler);
router.get('/:id/pdf', EstimateController.generatePDF as RequestHandler);
router.post('/:id/email', EstimateController.sendEmail as RequestHandler);

export default router;
