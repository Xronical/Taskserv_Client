import { Router, RequestHandler } from 'express';
import { authenticateUser } from '../middleware/auth';
import { generatePaymentsReport, getPaymentStatistics, getPaymentMethods } from '../controllers/paymentReport.controller';

const router = Router();

// Apply authentication middleware to all payment report routes
router.use(authenticateUser as RequestHandler);

// Generate payments report with aggregated data
router.get('/report', generatePaymentsReport as RequestHandler);

// Get payment statistics for dashboard
router.get('/statistics', getPaymentStatistics as RequestHandler);

// Get payment methods for filtering
router.get('/methods', getPaymentMethods as RequestHandler);

export default router;
