import { Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { z } from 'zod';

const templateSchema = z.object({
  name: z.string().min(3),
  isDefault: z.boolean().optional(),
  content: z.record(z.any()), // content must be a JSON object
  headerConfig: z.record(z.any()).optional(),
  footerConfig: z.record(z.any()).optional(),
  termsAndConditions: z.string().optional()
});

export class InvoiceTemplateController {
  static async getAll(req: Request, res: Response) {
    try {
      const templates = await prisma.invoiceTemplate.findMany({
        where: { companyId: req.companyId! },
        orderBy: { createdAt: 'desc' }
      });
      
      res.json(templates);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(500).json({ message });
    }
  }
  
  static async getById(req: Request, res: Response) {
    try {
      const template = await prisma.invoiceTemplate.findFirst({
        where: { 
          id: parseInt(req.params.id),
          companyId: req.companyId!
        }
      });
      
      if (!template) {
        return res.status(404).json({ message: 'Template not found' });
      }
      
      res.json(template);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(500).json({ message });
    }
  }
  
  static async create(req: Request, res: Response) {
    try {
      const validatedData = templateSchema.parse(req.body);
      
      // Check if this is the first template and set it as default if so
      const templateCount = await prisma.invoiceTemplate.count({
        where: { companyId: req.companyId! }
      });
      
      const isDefault = templateCount === 0 ? true : validatedData.isDefault || false;
      
      // If this template is being set as default, unset any other defaults
      if (isDefault) {
        await prisma.invoiceTemplate.updateMany({
          where: { companyId: req.companyId!, isDefault: true },
          data: { isDefault: false }
        });
      }
      
      const template = await prisma.invoiceTemplate.create({
        data: {
          ...validatedData,
          isDefault,
          company: { connect: { id: req.companyId! } }
        }
      });
      
      res.status(201).json(template);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ errors: error.errors });
      }
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(400).json({ message });
    }
  }
  
  static async update(req: Request, res: Response) {
    try {
      const validatedData = templateSchema.partial().parse(req.body);
      
      // First check if template exists and belongs to company
      const template = await prisma.invoiceTemplate.findFirst({
        where: { 
          id: parseInt(req.params.id),
          companyId: req.companyId!
        }
      });
      
      if (!template) {
        return res.status(404).json({ message: 'Template not found' });
      }
      
      // If this template is being set as default, unset any other defaults
      if (validatedData.isDefault) {
        await prisma.invoiceTemplate.updateMany({
          where: { 
            companyId: req.companyId!,
            isDefault: true,
            id: { not: template.id }
          },
          data: { isDefault: false }
        });
      }
      
      const updatedTemplate = await prisma.invoiceTemplate.update({
        where: { id: template.id },
        data: validatedData
      });
      
      res.json(updatedTemplate);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ errors: error.errors });
      }
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(400).json({ message });
    }
  }
  
  static async delete(req: Request, res: Response) {
    try {
      // First check if template exists and belongs to company
      const template = await prisma.invoiceTemplate.findFirst({
        where: { 
          id: parseInt(req.params.id),
          companyId: req.companyId!
        }
      });
      
      if (!template) {
        return res.status(404).json({ message: 'Template not found' });
      }
      
      // Check if this template is used by any invoices
      const invoiceCount = await prisma.invoice.count({
        where: { templateId: template.id }
      });
      
      if (invoiceCount > 0) {
        return res.status(400).json({ 
          message: 'Cannot delete template that is used by invoices' 
        });
      }
      
      // If this was the default template, set another one as default if available
      if (template.isDefault) {
        const anotherTemplate = await prisma.invoiceTemplate.findFirst({
          where: { 
            companyId: req.companyId!,
            id: { not: template.id }
          }
        });
        
        if (anotherTemplate) {
          await prisma.invoiceTemplate.update({
            where: { id: anotherTemplate.id },
            data: { isDefault: true }
          });
        }
      }
      
      await prisma.invoiceTemplate.delete({
        where: { id: template.id }
      });
      
      res.status(204).send();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(500).json({ message });
    }
  }
  
  static async setDefault(req: Request, res: Response) {
    try {
      // First check if template exists and belongs to company
      const template = await prisma.invoiceTemplate.findFirst({
        where: { 
          id: parseInt(req.params.id),
          companyId: req.companyId!
        }
      });
      
      if (!template) {
        return res.status(404).json({ message: 'Template not found' });
      }
      
      // Unset any existing defaults
      await prisma.invoiceTemplate.updateMany({
        where: { companyId: req.companyId!, isDefault: true },
        data: { isDefault: false }
      });
      
      // Set this one as default
      const updatedTemplate = await prisma.invoiceTemplate.update({
        where: { id: template.id },
        data: { isDefault: true }
      });
      
      res.json(updatedTemplate);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(500).json({ message });
    }
  }
  
  static async getDefault(req: Request, res: Response) {
    try {
      // Get default template
      const template = await prisma.invoiceTemplate.findFirst({
        where: { 
          companyId: req.companyId!,
          isDefault: true
        }
      });
      
      if (!template) {
        // No default template found, return first one or null
        const firstTemplate = await prisma.invoiceTemplate.findFirst({
          where: { companyId: req.companyId! }
        });
        
        return res.json(firstTemplate);
      }
      
      res.json(template);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(500).json({ message });
    }
  }
}
