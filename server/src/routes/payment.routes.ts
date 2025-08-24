import { Router, RequestHandler } from 'express';
import { PaymentController } from '../controllers/payment.controller';
import { authenticateUser } from '../middleware/auth';
import { validateRequest } from '../middleware/validate-request';
import { body } from 'express-validator';

const router = Router();
const paymentController = new PaymentController();

// Apply authentication middleware to all payment routes
router.use(authenticateUser as RequestHandler);

// Create a new payment
router.post(
  '/',
  [
    body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
    body('paymentMethod').isIn(['Card', 'ACH', 'Cash', 'Check', 'TaskServPay']).withMessage('Invalid payment method'),
    body('clientId').isInt({ min: 1 }).withMessage('Valid client ID is required'),
    body('invoiceId').optional().isInt({ min: 1 }).withMessage('Invoice ID must be a valid integer'),
    body('jobId').optional().isInt({ min: 1 }).withMessage('Job ID must be a valid integer'),
    body('tip').optional().isFloat({ min: 0 }).withMessage('Tip must be a positive number'),
  ],
  validateRequest as RequestHandler,
  paymentController.createPayment as RequestHandler
);

// Get all payments
router.get(
  '/',
  paymentController.getPayments as RequestHandler
);

// Get payments for a specific client
router.get(
  '/client/:clientId',
  paymentController.getClientPayments as RequestHandler
);

// Get payments for a specific job
router.get(
  '/job/:jobId',
  paymentController.getJobPayments as RequestHandler
);

// Get payments for a specific invoice
router.get(
  '/invoice/:invoiceId',
  paymentController.getInvoicePayments as RequestHandler
);

// Get a specific payment
router.get(
  '/:id',
  paymentController.getPayment as RequestHandler
);

// Update a payment
router.put(
  '/:id',
  [
    body('amount').optional().isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
    body('paymentMethod').optional().isIn(['Card', 'ACH', 'Cash', 'Check', 'TaskServPay']).withMessage('Invalid payment method'),
    body('status').optional().isIn(['Pending', 'Completed', 'Failed', 'Refunded', 'Voided']).withMessage('Invalid payment status'),
    body('clientId').optional().isInt({ min: 1 }).withMessage('Valid client ID is required'),
    body('invoiceId').optional().isInt({ min: 1 }).withMessage('Invoice ID must be a valid integer'),
    body('jobId').optional().isInt({ min: 1 }).withMessage('Job ID must be a valid integer'),
    body('tip').optional().isFloat({ min: 0 }).withMessage('Tip must be a positive number'),
  ],
  validateRequest as RequestHandler,
  paymentController.updatePayment as RequestHandler
);

// Delete a payment
router.delete(
  '/:id',
  paymentController.deletePayment as RequestHandler
);

// Send receipt for a payment
router.post(
  '/:id/receipt',
  paymentController.sendReceipt as RequestHandler
);

export default router;
