"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const payment_controller_1 = require("../controllers/payment.controller");
const auth_1 = require("../middleware/auth");
const validate_request_1 = require("../middleware/validate-request");
const express_validator_1 = require("express-validator");
const router = (0, express_1.Router)();
const paymentController = new payment_controller_1.PaymentController();
// Apply authentication middleware to all payment routes
router.use(auth_1.authenticateUser);
// Create a new payment
router.post('/', [
    (0, express_validator_1.body)('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
    (0, express_validator_1.body)('paymentMethod').isIn(['Card', 'ACH', 'Cash', 'Check', 'TaskServPay']).withMessage('Invalid payment method'),
    (0, express_validator_1.body)('clientId').isInt({ min: 1 }).withMessage('Valid client ID is required'),
    (0, express_validator_1.body)('invoiceId').optional().isInt({ min: 1 }).withMessage('Invoice ID must be a valid integer'),
    (0, express_validator_1.body)('jobId').optional().isInt({ min: 1 }).withMessage('Job ID must be a valid integer'),
    (0, express_validator_1.body)('tip').optional().isFloat({ min: 0 }).withMessage('Tip must be a positive number'),
], validate_request_1.validateRequest, paymentController.createPayment);
// Get all payments
router.get('/', paymentController.getPayments);
// Get payments for a specific client
router.get('/client/:clientId', paymentController.getClientPayments);
// Get payments for a specific job
router.get('/job/:jobId', paymentController.getJobPayments);
// Get payments for a specific invoice
router.get('/invoice/:invoiceId', paymentController.getInvoicePayments);
// Get a specific payment
router.get('/:id', paymentController.getPayment);
// Update a payment
router.put('/:id', [
    (0, express_validator_1.body)('amount').optional().isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
    (0, express_validator_1.body)('paymentMethod').optional().isIn(['Card', 'ACH', 'Cash', 'Check', 'TaskServPay']).withMessage('Invalid payment method'),
    (0, express_validator_1.body)('status').optional().isIn(['Pending', 'Completed', 'Failed', 'Refunded', 'Voided']).withMessage('Invalid payment status'),
    (0, express_validator_1.body)('clientId').optional().isInt({ min: 1 }).withMessage('Valid client ID is required'),
    (0, express_validator_1.body)('invoiceId').optional().isInt({ min: 1 }).withMessage('Invoice ID must be a valid integer'),
    (0, express_validator_1.body)('jobId').optional().isInt({ min: 1 }).withMessage('Job ID must be a valid integer'),
    (0, express_validator_1.body)('tip').optional().isFloat({ min: 0 }).withMessage('Tip must be a positive number'),
], validate_request_1.validateRequest, paymentController.updatePayment);
// Delete a payment
router.delete('/:id', paymentController.deletePayment);
// Send receipt for a payment
router.post('/:id/receipt', paymentController.sendReceipt);
exports.default = router;
