import { Router, RequestHandler } from 'express';
import {
  getTaxRates,
  getTaxRate,
  createTaxRate,
  updateTaxRate,
  deleteTaxRate
} from '../controllers/taxRate.controller';
import { authenticateUser } from '../middleware/auth';
import { responseHandler } from '../middleware/responseHandler';

const router = Router();

// Apply middleware to all tax rate routes
router.use(authenticateUser as RequestHandler);
router.use(responseHandler as RequestHandler);

// GET /tax-rates - Get all tax rates
router.get('/', getTaxRates);

// GET /tax-rates/:id - Get a single tax rate
router.get('/:id', getTaxRate);

// POST /tax-rates - Create a new tax rate
router.post('/', createTaxRate);

// PUT /tax-rates/:id - Update a tax rate
router.put('/:id', updateTaxRate);

// DELETE /tax-rates/:id - Delete a tax rate
router.delete('/:id', deleteTaxRate);

export default router;
