import { Request, Response } from 'express';
import invoiceTemplateService from '../services/invoiceTemplateService';
import { BadRequestError } from '../errors/bad-request-error';
import { NotFoundError } from '../errors/not-found-error';

/**
 * Controller for invoice template endpoints
 */
class InvoiceTemplateController {
  
  /**
   * Get all templates for a company
   */
  async getTemplates(req: Request, res: Response) {
    try {
      const { companyId } = req.user!;
      const templates = await invoiceTemplateService.getAllTemplates(companyId);
      
      return res.status(200).json({
        success: true,
        data: templates,
      });
    } catch (error: any) {
      console.error('Error in getTemplates:', error);
      
      return res.status(500).json({
        success: false,
        error: error.message || 'Failed to retrieve templates',
      });
    }
  }
  
  /**
   * Get a single template by ID
   */
  async getTemplateById(req: Request, res: Response) {
    try {
      const { companyId } = req.user!;
      const { id } = req.params;
      
      const template = await invoiceTemplateService.getTemplateById(Number(id), companyId);
      
      return res.status(200).json({
        success: true,
        data: template,
      });
    } catch (error: any) {
      console.error('Error in getTemplateById:', error);
      
      if (error instanceof NotFoundError) {
        return res.status(404).json({
          success: false,
          error: error.message,
        });
      }
      
      return res.status(500).json({
        success: false,
        error: error.message || 'Failed to retrieve template',
      });
    }
  }
  
  /**
   * Create a new template
   */
  async createTemplate(req: Request, res: Response) {
    try {
      const { companyId } = req.user!;
      const templateData = req.body;
      
      if (!templateData.name) {
        throw new BadRequestError('Template name is required');
      }
      
      if (!templateData.content) {
        throw new BadRequestError('Template content is required');
      }
      
      const template = await invoiceTemplateService.createTemplate(companyId, templateData);
      
      return res.status(201).json({
        success: true,
        data: template,
      });
    } catch (error: any) {
      console.error('Error in createTemplate:', error);
      
      if (error instanceof BadRequestError) {
        return res.status(400).json({
          success: false,
          error: error.message,
        });
      }
      
      return res.status(500).json({
        success: false,
        error: error.message || 'Failed to create template',
      });
    }
  }
  
  /**
   * Update a template
   */
  async updateTemplate(req: Request, res: Response) {
    try {
      const { companyId } = req.user!;
      const { id } = req.params;
      const updateData = req.body;
      
      const template = await invoiceTemplateService.updateTemplate(
        Number(id),
        companyId,
        updateData
      );
      
      return res.status(200).json({
        success: true,
        data: template,
      });
    } catch (error: any) {
      console.error('Error in updateTemplate:', error);
      
      if (error instanceof NotFoundError) {
        return res.status(404).json({
          success: false,
          error: error.message,
        });
      }
      
      return res.status(500).json({
        success: false,
        error: error.message || 'Failed to update template',
      });
    }
  }
  
  /**
   * Delete a template
   */
  async deleteTemplate(req: Request, res: Response) {
    try {
      const { companyId } = req.user!;
      const { id } = req.params;
      
      await invoiceTemplateService.deleteTemplate(Number(id), companyId);
      
      return res.status(200).json({
        success: true,
        message: 'Template deleted successfully',
      });
    } catch (error: any) {
      console.error('Error in deleteTemplate:', error);
      
      if (error instanceof NotFoundError) {
        return res.status(404).json({
          success: false,
          error: error.message,
        });
      }
      
      return res.status(500).json({
        success: false,
        error: error.message || 'Failed to delete template',
      });
    }
  }
  
  /**
   * Set a template as the default
   */
  async setDefaultTemplate(req: Request, res: Response) {
    try {
      const { companyId } = req.user!;
      const { id } = req.params;
      
      const template = await invoiceTemplateService.setDefaultTemplate(
        Number(id),
        companyId
      );
      
      return res.status(200).json({
        success: true,
        data: template,
      });
    } catch (error: any) {
      console.error('Error in setDefaultTemplate:', error);
      
      if (error instanceof NotFoundError) {
        return res.status(404).json({
          success: false,
          error: error.message,
        });
      }
      
      return res.status(500).json({
        success: false,
        error: error.message || 'Failed to set default template',
      });
    }
  }
  
  /**
   * Get the default template
   */
  async getDefaultTemplate(req: Request, res: Response) {
    try {
      const { companyId } = req.user!;
      
      const template = await invoiceTemplateService.getDefaultTemplate(companyId);
      
      return res.status(200).json({
        success: true,
        data: template,
      });
    } catch (error: any) {
      console.error('Error in getDefaultTemplate:', error);
      
      return res.status(500).json({
        success: false,
        error: error.message || 'Failed to retrieve default template',
      });
    }
  }
}

export default new InvoiceTemplateController();
