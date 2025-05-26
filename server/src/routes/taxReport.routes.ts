import { Router } from 'express';
import {
  generateTaxReport,
  getTaxStatistics,
  getJobTaxBreakdown
} from '../controllers/taxReport.controller';

const router = Router();

// GET /reports/tax - Generate tax report
router.get('/tax', generateTaxReport);

// GET /reports/tax/statistics - Get tax statistics for dashboard
router.get('/tax/statistics', getTaxStatistics);

// GET /reports/tax/job/:jobId - Get tax breakdown for a specific job
router.get('/tax/job/:jobId', getJobTaxBreakdown);

export default router;
