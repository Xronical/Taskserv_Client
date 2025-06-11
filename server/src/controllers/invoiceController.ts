import { Request, Response } from 'express';
import invoiceService from '../services/invoiceService';
import pdfService from '../services/pdfService';
import { BadRequestError } from '../errors/bad-request-error';
import { NotFoundError } from '../errors/not-found-error';

/**
 * Controller for invoice-related endpoints
 */
export class InvoiceController {
  
  /**
   * Get all invoices
   */
  async getInvoices(req: Request, res: Response) {
    try {
      const { companyId } = req.user!;
      const invoices = await invoiceService.getAllInvoices(companyId);
      
      return res.status(200).json({
        success: true,
        data: invoices,
      });
    } catch (error: any) {
      console.error('Error in getInvoices:', error);
      
      return res.status(500).json({
        success: false,
        error: error.message || 'Failed to retrieve invoices',
      });
    }
  }
  
  /**
   * Get a single invoice by ID
   */
  async getInvoiceById(req: Request, res: Response) {
    try {
      const { companyId } = req.user!;
      const { id } = req.params;
      
      const invoice = await invoiceService.getInvoiceById(Number(id), companyId);
      
      return res.status(200).json({
        success: true,
        data: invoice,
      });
    } catch (error: any) {
      console.error('Error in getInvoiceById:', error);
      
      if (error instanceof NotFoundError) {
        return res.status(404).json({
          success: false,
          error: error.message,
        });
      }
      
      return res.status(500).json({
        success: false,
        error: error.message || 'Failed to retrieve invoice',
      });
    }
  }
  
  /**
   * Create an invoice from job data
   */
  async createInvoiceFromJob(req: Request, res: Response) {
    try {
      const { companyId } = req.user!;
      const { jobId } = req.body;
      
      if (!jobId) {
        throw new BadRequestError('Job ID is required');
      }
      
      const invoice = await invoiceService.createInvoiceFromJob(
        Number(jobId),
        companyId
      );
      
      return res.status(201).json({
        success: true,
        data: invoice,
      });
    } catch (error: any) {
      console.error('Error in createInvoiceFromJob:', error);
      
      if (error instanceof BadRequestError) {
        return res.status(400).json({
          success: false,
          error: error.message,
        });
      }
      
      if (error instanceof NotFoundError) {
        return res.status(404).json({
          success: false,
          error: error.message,
        });
      }
      
      return res.status(500).json({
        success: false,
        error: error.message || 'Failed to create invoice',
      });
    }
  }
  
  /**
   * Update an invoice
   */
  async updateInvoice(req: Request, res: Response) {
    try {
      const { companyId } = req.user!;
      const { id } = req.params;
      const updateData = req.body;
      
      const invoice = await invoiceService.updateInvoice(
        Number(id),
        companyId,
        updateData
      );
      
      return res.status(200).json({
        success: true,
        data: invoice,
      });
    } catch (error: any) {
      console.error('Error in updateInvoice:', error);
      
      if (error instanceof NotFoundError) {
        return res.status(404).json({
          success: false,
          error: error.message,
        });
      }
      
      return res.status(500).json({
        success: false,
        error: error.message || 'Failed to update invoice',
      });
    }
  }
  
  /**
   * Mark an invoice as sent
   */
  async markAsSent(req: Request, res: Response) {
    try {
      const { companyId } = req.user!;
      const { id } = req.params;
      
      const invoice = await invoiceService.markAsSent(Number(id), companyId);
      
      return res.status(200).json({
        success: true,
        data: invoice,
      });
    } catch (error: any) {
      console.error('Error in markAsSent:', error);
      
      if (error instanceof NotFoundError) {
        return res.status(404).json({
          success: false,
          error: error.message,
        });
      }
      
      return res.status(500).json({
        success: false,
        error: error.message || 'Failed to mark invoice as sent',
      });
    }
  }
  
  /**
   * Delete an invoice
   */
  async deleteInvoice(req: Request, res: Response) {
    try {
      const { companyId } = req.user!;
      const { id } = req.params;
      
      await invoiceService.deleteInvoice(Number(id), companyId);
      
      return res.status(200).json({
        success: true,
        message: 'Invoice deleted successfully',
      });
    } catch (error: any) {
      console.error('Error in deleteInvoice:', error);
      
      if (error instanceof NotFoundError) {
        return res.status(404).json({
          success: false,
          error: error.message,
        });
      }
      
      return res.status(500).json({
        success: false,
        error: error.message || 'Failed to delete invoice',
      });
    }
  }
    /**
   * Generate a PDF for an invoice
   */
  async generatePDF(req: Request, res: Response) {
    try {
      const { companyId } = req.user!;
      const { id } = req.params;
      
      // Verify invoice belongs to company
      await invoiceService.getInvoiceById(Number(id), companyId);
      
      // Generate PDF
      const pdfPath = await pdfService.generateInvoicePDF(Number(id));
      
      // Return the file for download
      return res.download(pdfPath, `Invoice-${id}.pdf`, (err) => {
        if (err) {
          console.error('Error sending PDF:', err);
        }
        
        // Attempt to clean up the file after sending
        try {
          // Comment this out in production if you want to keep PDFs
          // fs.unlinkSync(pdfPath);
        } catch (unlinkErr) {
          console.error('Error deleting PDF file:', unlinkErr);
        }
      });
    } catch (error: any) {
      console.error('Error in generatePDF:', error);
      
      if (error instanceof NotFoundError) {
        return res.status(404).json({
          success: false,
          error: error.message,
        });
      }
      
      return res.status(500).json({
        success: false,
        error: error.message || 'Failed to generate PDF',
      });
    }
  }

  /**
   * Send invoice by email
   */
  async sendInvoiceEmail(req: Request, res: Response) {
    try {
      const { companyId } = req.user!;
      const { id } = req.params;
      const emailData = req.body;
      
      // Validate email data
      if (!emailData.to || !emailData.subject || !emailData.message) {
        throw new BadRequestError('Email requires recipient, subject, and message');
      }
      
      // Send email
      await invoiceService.sendInvoiceEmail(Number(id), companyId, emailData);
      
      return res.status(200).json({
        success: true,
        message: 'Invoice sent successfully',
      });
    } catch (error: any) {
      console.error('Error in sendInvoiceEmail:', error);
      
      if (error instanceof BadRequestError) {
        return res.status(400).json({
          success: false,
          error: error.message,
        });
      }
      
      if (error instanceof NotFoundError) {
        return res.status(404).json({
          success: false,
          error: error.message,
        });
      }
      
      return res.status(500).json({
        success: false,
        error: error.message || 'Failed to send invoice email',      });
    }  }

  /**
   * Update invoice status
   */
  async updateStatus(req: Request, res: Response) {
    try {
      const { companyId } = req.user!;
      const { id } = req.params;
      const { status } = req.body;
      
      if (!status) {
        return res.status(400).json({
          success: false,
          error: 'Status is required',
        });
      }
      
      const invoice = await invoiceService.updateInvoice(Number(id), companyId, { status });
      
      return res.status(200).json({
        success: true,
        data: invoice,
        message: 'Invoice status updated successfully',
      });
    } catch (error: any) {
      console.error('Error in updateStatus:', error);
      
      if (error instanceof NotFoundError) {
        return res.status(404).json({
          success: false,
          error: error.message,
        });
      }
      
      return res.status(500).json({
        success: false,
        error: error.message || 'Failed to update invoice status',
      });
    }
  }
}

export default new InvoiceController();
