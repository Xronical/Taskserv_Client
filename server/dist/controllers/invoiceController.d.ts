import { Request, Response } from 'express';
/**
 * Controller for invoice-related endpoints
 */
export declare class InvoiceController {
    /**
     * Get all invoices
     */
    getInvoices(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /**
     * Get a single invoice by ID
     */
    getInvoiceById(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /**
     * Create an invoice from job data
     */
    createInvoiceFromJob(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /**
     * Update an invoice
     */
    updateInvoice(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /**
     * Mark an invoice as sent
     */
    markAsSent(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /**
     * Delete an invoice
     */
    deleteInvoice(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /**
   * Generate a PDF for an invoice
   */
    generatePDF(req: Request, res: Response): Promise<void | Response<any, Record<string, any>>>;
    /**
     * Send invoice by email
     */
    sendInvoiceEmail(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /**
     * Update invoice status
     */
    updateStatus(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
}
declare const _default: InvoiceController;
export default _default;
