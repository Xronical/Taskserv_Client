import { Router, RequestHandler } from 'express';
import { CompanyController } from '../controllers/company.controller';
import { authenticateUser } from '../middleware/auth';

const router = Router();

// Apply authentication middleware to numbering settings routes
router.get('/numbering-settings', authenticateUser as RequestHandler, CompanyController.getNumberingSettings as RequestHandler);
router.put('/numbering-settings', authenticateUser as RequestHandler, CompanyController.updateNumberingSettings as RequestHandler);

// Company creation route (no auth needed for initial company creation during registration)
router.post('/', CompanyController.create as RequestHandler);

export default router;
