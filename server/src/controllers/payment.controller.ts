import { Request, Response } from 'express';
import { PaymentService } from '../services/payment.service';
import { CustomRequestHandler } from '../types/express';

export class PaymentController {
  private paymentService: PaymentService;

  constructor() {
    this.paymentService = new PaymentService();
  }

  createPayment: CustomRequestHandler = async (req: Request, res: Response) => {
    try {
      const payment = await this.paymentService.createPayment({
        ...req.body,
        companyId: req.companyId
      });
      
      res.status(201).json({
        status: 'success',
        data: payment
      });
    } catch (error) {
      console.error('Error creating payment:', error);
      res.status(500).json({
        status: 'error',
        message: error instanceof Error ? error.message : 'Failed to create payment'
      });
    }
  };

  getPayments: CustomRequestHandler = async (req: Request, res: Response) => {
    try {
      const payments = await this.paymentService.getPaymentsByCompany(req.companyId!);
      
      res.json({
        status: 'success',
        data: payments
      });
    } catch (error) {
      console.error('Error fetching payments:', error);
      res.status(500).json({
        status: 'error',
        message: error instanceof Error ? error.message : 'Failed to fetch payments'
      });
    }
  };

  getClientPayments: CustomRequestHandler = async (req: Request, res: Response) => {
    try {
      const clientId = parseInt(req.params.clientId);
      const payments = await this.paymentService.getPaymentsByClient(clientId, req.companyId!);
      
      res.json({
        status: 'success',
        data: payments
      });
    } catch (error) {
      console.error('Error fetching client payments:', error);
      res.status(500).json({
        status: 'error',
        message: error instanceof Error ? error.message : 'Failed to fetch client payments'
      });
    }
  };

  getJobPayments: CustomRequestHandler = async (req: Request, res: Response) => {
    try {
      const jobId = parseInt(req.params.jobId);
      if (isNaN(jobId)) {
        return res.status(400).json({
          status: 'error',
          message: 'Invalid job ID'
        });
      }

      const payments = await this.paymentService.getPaymentsByJob(jobId, req.companyId!);
      
      res.json({
        status: 'success',
        data: payments
      });
    } catch (error) {
      console.error('Error fetching job payments:', error);
      res.status(500).json({
        status: 'error',
        message: error instanceof Error ? error.message : 'Failed to fetch job payments'
      });
    }
  };

  getInvoicePayments: CustomRequestHandler = async (req: Request, res: Response) => {
    try {
      const invoiceId = parseInt(req.params.invoiceId);
      const payments = await this.paymentService.getPaymentsByInvoice(invoiceId, req.companyId!);
      
      res.json({
        status: 'success',
        data: payments
      });
    } catch (error) {
      console.error('Error fetching invoice payments:', error);
      res.status(500).json({
        status: 'error',
        message: error instanceof Error ? error.message : 'Failed to fetch invoice payments'
      });
    }
  };

  getPayment: CustomRequestHandler = async (req: Request, res: Response) => {
    try {
      const paymentId = parseInt(req.params.id);
      const payment = await this.paymentService.getPaymentById(paymentId, req.companyId!);
      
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
    } catch (error) {
      console.error('Error fetching payment:', error);
      res.status(500).json({
        status: 'error',
        message: error instanceof Error ? error.message : 'Failed to fetch payment'
      });
    }
  };

  updatePayment: CustomRequestHandler = async (req: Request, res: Response) => {
    try {
      const paymentId = parseInt(req.params.id);
      const payment = await this.paymentService.updatePayment(paymentId, req.companyId!, req.body);
      
      res.json({
        status: 'success',
        data: payment
      });
    } catch (error) {
      console.error('Error updating payment:', error);
      res.status(500).json({
        status: 'error',
        message: error instanceof Error ? error.message : 'Failed to update payment'
      });
    }
  };

  deletePayment: CustomRequestHandler = async (req: Request, res: Response) => {
    try {
      const paymentId = parseInt(req.params.id);
      await this.paymentService.deletePayment(paymentId, req.companyId!);
      
      res.json({
        status: 'success',
        message: 'Payment deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting payment:', error);
      res.status(500).json({
        status: 'error',
        message: error instanceof Error ? error.message : 'Failed to delete payment'
      });
    }
  };

  sendReceipt: CustomRequestHandler = async (req: Request, res: Response) => {
    try {
      const paymentId = parseInt(req.params.id);
      const payment = await this.paymentService.sendReceipt(paymentId, req.companyId!);
      
      res.json({
        status: 'success',
        data: payment,
        message: 'Receipt sent successfully'
      });
    } catch (error) {
      console.error('Error sending receipt:', error);
      res.status(500).json({
        status: 'error',
        message: error instanceof Error ? error.message : 'Failed to send receipt'
      });
    }
  };
}
