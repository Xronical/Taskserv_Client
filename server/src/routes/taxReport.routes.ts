import { Router, RequestHandler } from 'express';
import {
  generateTaxReport,
  getTaxStatistics,
  getJobTaxBreakdown
} from '../controllers/taxReport.controller';
import { authenticateUser } from '../middleware/auth';

const router = Router();

// GET /reports/tax - Generate tax report
router.get('/', authenticateUser as RequestHandler, generateTaxReport as RequestHandler);

// GET /reports/tax/statistics - Get tax statistics for dashboard
router.get('/statistics', authenticateUser as RequestHandler, getTaxStatistics as RequestHandler);

// GET /reports/tax/job/:jobId - Get tax breakdown for a specific job
router.get('/job/:jobId', authenticateUser as RequestHandler, getJobTaxBreakdown as RequestHandler);

export default router;
