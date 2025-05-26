"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentController = void 0;
const payment_service_1 = require("../services/payment.service");
class PaymentController {
    constructor() {
        this.createPayment = async (req, res) => {
            try {
                const payment = await this.paymentService.createPayment(Object.assign(Object.assign({}, req.body), { companyId: req.companyId }));
                res.status(201).json({
                    status: 'success',
                    data: payment
                });
            }
            catch (error) {
                console.error('Error creating payment:', error);
                res.status(500).json({
                    status: 'error',
                    message: error instanceof Error ? error.message : 'Failed to create payment'
                });
            }
        };
        this.getPayments = async (req, res) => {
            try {
                const payments = await this.paymentService.getPaymentsByCompany(req.companyId);
                res.json({
                    status: 'success',
                    data: payments
                });
            }
            catch (error) {
                console.error('Error fetching payments:', error);
                res.status(500).json({
                    status: 'error',
                    message: error instanceof Error ? error.message : 'Failed to fetch payments'
                });
            }
        };
        this.getClientPayments = async (req, res) => {
            try {
                const clientId = parseInt(req.params.clientId);
                const payments = await this.paymentService.getPaymentsByClient(clientId, req.companyId);
                res.json({
                    status: 'success',
                    data: payments
                });
            }
            catch (error) {
                console.error('Error fetching client payments:', error);
                res.status(500).json({
                    status: 'error',
                    message: error instanceof Error ? error.message : 'Failed to fetch client payments'
                });
            }
        };
        this.getJobPayments = async (req, res) => {
            try {
                const jobId = parseInt(req.params.jobId);
                if (isNaN(jobId)) {
                    return res.status(400).json({
                        status: 'error',
                        message: 'Invalid job ID'
                    });
                }
                const payments = await this.paymentService.getPaymentsByJob(jobId, req.companyId);
                res.json({
                    status: 'success',
                    data: payments
                });
            }
            catch (error) {
                console.error('Error fetching job payments:', error);
                res.status(500).json({
                    status: 'error',
                    message: error instanceof Error ? error.message : 'Failed to fetch job payments'
                });
            }
        };
        this.getInvoicePayments = async (req, res) => {
            try {
                const invoiceId = parseInt(req.params.invoiceId);
                const payments = await this.paymentService.getPaymentsByInvoice(invoiceId, req.companyId);
                res.json({
                    status: 'success',
                    data: payments
                });
            }
            catch (error) {
                console.error('Error fetching invoice payments:', error);
                res.status(500).json({
                    status: 'error',
                    message: error instanceof Error ? error.message : 'Failed to fetch invoice payments'
                });
            }
        };
        this.getPayment = async (req, res) => {
            try {
                const paymentId = parseInt(req.params.id);
                const payment = await this.paymentService.getPaymentById(paymentId, req.companyId);
                if (!payment) {
                    return res.status(404).json({
                        status: 'error',
                        message: 'Payment not found'
                    });
                }
                res.json({
                    status: 'success',
                    data: payment
                });
            }
            catch (error) {
                console.error('Error fetching payment:', error);
                res.status(500).json({
                    status: 'error',
                    message: error instanceof Error ? error.message : 'Failed to fetch payment'
                });
            }
        };
        this.updatePayment = async (req, res) => {
            try {
                const paymentId = parseInt(req.params.id);
                const payment = await this.paymentService.updatePayment(paymentId, req.companyId, req.body);
                res.json({
                    status: 'success',
                    data: payment
                });
            }
            catch (error) {
                console.error('Error updating payment:', error);
                res.status(500).json({
                    status: 'error',
                    message: error instanceof Error ? error.message : 'Failed to update payment'
                });
            }
        };
        this.deletePayment = async (req, res) => {
            try {
                const paymentId = parseInt(req.params.id);
                await this.paymentService.deletePayment(paymentId, req.companyId);
                res.json({
                    status: 'success',
                    message: 'Payment deleted successfully'
                });
            }
            catch (error) {
                console.error('Error deleting payment:', error);
                res.status(500).json({
                    status: 'error',
                    message: error instanceof Error ? error.message : 'Failed to delete payment'
                });
            }
        };
        this.sendReceipt = async (req, res) => {
            try {
                const paymentId = parseInt(req.params.id);
                const payment = await this.paymentService.sendReceipt(paymentId, req.companyId);
                res.json({
                    status: 'success',
                    data: payment,
                    message: 'Receipt sent successfully'
                });
            }
            catch (error) {
                console.error('Error sending receipt:', error);
                res.status(500).json({
                    status: 'error',
                    message: error instanceof Error ? error.message : 'Failed to send receipt'
                });
            }
        };
        this.paymentService = new payment_service_1.PaymentService();
    }
}
exports.PaymentController = PaymentController;
