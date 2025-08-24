import { Router } from 'express';
import { ItemsServicesReportController } from '../controllers/reports/itemsServices.controller';
import { authenticateUser } from '../middleware/auth';
import { responseHandler } from '../middleware/responseHandler';

const router = Router();

// Apply middleware to all routes
router.use(authenticateUser);
router.use(responseHandler);

// Items & Services Report Routes
router.get('/', ItemsServicesReportController.getItemsServicesReport);
router.get('/categories', ItemsServicesReportController.getCategories);

export default router;
