import { Request, Response } from 'express';
import { EstimateService, EstimateCreateInput, EstimateUpdateInput } from '../services/estimate.service';
import { z } from 'zod';
import { EstimateStatus } from '@prisma/client';

// Schema for estimate items
const estimateItemSchema = z.object({
  id: z.number().optional(),
  name: z.string().min(1),
  description: z.string().nullable().optional(),
  quantity: z.number().min(1),
  price: z.number().min(0),
  tax: z.number().min(0).max(100).optional(),
  pricebookItemId: z.number().nullable().optional()
});

// Schema for creating/updating estimates
const estimateSchema = z.object({
  title: z.string().min(2),
  description: z.string().nullable().optional(),
  clientId: z.number(),
  status: z.nativeEnum(EstimateStatus).optional(),
  termsAndConditions: z.string().nullable().optional(),
  validUntil: z.string().nullable().optional(),
  items: z.array(estimateItemSchema)
});

// Schema for status updates
const statusUpdateSchema = z.object({
  status: z.nativeEnum(EstimateStatus)
});

// Schema for email data
const emailSchema = z.object({
  to: z.string().email(),
  cc: z.string().optional(),
  bcc: z.string().optional(),
  subject: z.string().min(1),
  message: z.string().min(1),
  attachPdf: z.boolean(),
  sendCopy: z.boolean()
});

export class EstimateController {
  static async create(req: Request, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const validatedData = estimateSchema.parse(req.body);
      
      const createData: EstimateCreateInput = {
        ...validatedData,
        companyId: req.companyId,
        validUntil: validatedData.validUntil ? new Date(validatedData.validUntil) : null
      };

      const estimate = await EstimateService.create(createData);
      res.status(201).json(estimate);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ errors: error.errors });
      }
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(400).json({ message });
    }
  }

  static async findAll(req: Request, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }
      const estimates = await EstimateService.findAll(req.companyId);
      res.json(estimates);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(500).json({ message });
    }
  }

  static async findById(req: Request, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }
      const estimate = await EstimateService.findById(
        parseInt(req.params.id),
        req.companyId
      );
      if (!estimate) {
        return res.status(404).json({ message: 'Estimate not found' });
      }
      res.json(estimate);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(500).json({ message });
    }
  }

  static async update(req: Request, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const validatedData = estimateSchema.parse(req.body);
      const updateData: Partial<EstimateUpdateInput> = {
        ...validatedData,
        validUntil: validatedData.validUntil ? new Date(validatedData.validUntil) : null
      };

      const estimate = await EstimateService.update(
        parseInt(req.params.id),
        req.companyId,
        updateData
      );
      res.json(estimate);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ errors: error.errors });
      }
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(400).json({ message });
    }
  }

  static async updateStatus(req: Request, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const { status } = statusUpdateSchema.parse(req.body);

      const estimate = await EstimateService.updateStatus(
        parseInt(req.params.id),
        req.companyId,
        status
      );
      res.json(estimate);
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
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }
      await EstimateService.delete(
        parseInt(req.params.id),
        req.companyId
      );
      res.status(204).send();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(500).json({ message });
    }
  }

  static async convertToJob(req: Request, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }
      const result = await EstimateService.convertToJob(
        parseInt(req.params.id),
        req.companyId
      );
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(400).json({ message });
    }
  }

  static async getAvailablePricebookItems(req: Request, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }
      const items = await EstimateService.getAvailablePricebookItems(req.companyId);
      res.json(items);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(500).json({ message });
    }
  }

  static async generatePDF(req: Request, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const pdfPath = await EstimateService.generatePDF(
        parseInt(req.params.id),
        req.companyId
      );

      // Return the file for download
      return res.download(pdfPath, `Estimate-${req.params.id}.pdf`, (err) => {
        if (err) {
          console.error('Error sending PDF:', err);
        }
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(500).json({ message });
    }
  }

  static async sendEmail(req: Request, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const validatedData = emailSchema.parse(req.body);

      await EstimateService.sendEmail(
        parseInt(req.params.id),
        req.companyId,
        validatedData
      );

      res.json({ message: 'Estimate sent successfully' });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ errors: error.errors });
      }
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(400).json({ message });
    }
  }
}
