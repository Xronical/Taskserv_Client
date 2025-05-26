import { Request, Response } from 'express';
/**
 * Controller for invoice template endpoints
 */
declare class InvoiceTemplateController {
    /**
     * Get all templates for a company
     */
    getTemplates(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /**
     * Get a single template by ID
     */
    getTemplateById(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /**
     * Create a new template
     */
    createTemplate(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /**
     * Update a template
     */
    updateTemplate(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /**
     * Delete a template
     */
    deleteTemplate(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /**
     * Set a template as the default
     */
    setDefaultTemplate(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /**
     * Get the default template
     */
    getDefaultTemplate(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
}
declare const _default: InvoiceTemplateController;
export default _default;
