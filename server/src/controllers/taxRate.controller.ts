import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { NotFoundError, BadRequestError } from '../errors';
import { RequestWithCompany } from '../types/custom';
import { TaxRateService } from '../services/taxRate.service';

const taxRateSchema = z.object({
  name: z.string().min(1),
  rate: z.number().min(0).max(100),
  description: z.string().optional(),
  isDefault: z.boolean().optional(),
  isActive: z.boolean().optional(),
  isGrouped: z.boolean().optional(),
  agencyInfo: z.string().optional()
});

// Get all tax rates
interface ExtendedResponse extends Response {
  successWithToast: (data: any, message?: string) => void;
  successWithoutToast: (data: any) => void;
  sendError: (status: number, message: string) => void;
}

export const getTaxRates = async (req: RequestWithCompany, res: Response) => {
  try {
    if (!req.companyId) {
      return (res as ExtendedResponse).sendError(401, 'Unauthorized');
    }
    
    const taxRates = await TaxRateService.findAll(req.companyId);
    console.log(`Found ${taxRates.length} tax rates for company ${req.companyId}`);

    // Check if this is a request from job items tab (check headers)
    const suppressToast = req.headers['x-suppress-toast'] === 'true';
    
    if (suppressToast) {
      (res as ExtendedResponse).successWithoutToast(taxRates);
    } else {
      (res as ExtendedResponse).successWithToast(taxRates, 'Tax rates loaded successfully');
    }
  } catch (error) {
    console.error('Error in getTaxRates controller:', error);
    (res as ExtendedResponse).sendError(500, error instanceof Error ? error.message : 'An unknown error occurred');
  }
};

// Get a single tax rate by ID
export const getTaxRate = async (req: RequestWithCompany, res: Response) => {
  try {
    if (!req.companyId) {
      return (res as ExtendedResponse).sendError(401, 'Unauthorized');
    }

    const { id } = req.params;
    const taxRate = await TaxRateService.findById(Number(id), req.companyId);

    // Check if this is a request from job items tab (check headers)
    const suppressToast = req.headers['x-suppress-toast'] === 'true';
    
    if (suppressToast) {
      (res as ExtendedResponse).successWithoutToast(taxRate);
    } else {
      (res as ExtendedResponse).successWithToast(taxRate, 'Tax rate loaded successfully');
    }
  } catch (error) {
    if (error instanceof NotFoundError) {
      (res as ExtendedResponse).sendError(404, error.message);
    } else {
      (res as ExtendedResponse).sendError(500, error instanceof Error ? error.message : 'An unknown error occurred');
    }
  }
};

// Create a new tax rate
export const createTaxRate = async (req: RequestWithCompany, res: Response) => {
  try {
    if (!req.companyId) {
      return res.status(401).json({ 
        status: 'error',
        message: 'Unauthorized' 
      });
    }

    const validatedData = taxRateSchema.parse(req.body);
    
    const taxRate = await TaxRateService.create({
      ...validatedData,
      companyId: req.companyId
    });    res.status(201).json({
      status: 'success',
      data: taxRate,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        status: 'error',
        message: 'Validation error', 
        errors: error.errors.map(err => ({
          path: err.path,
          message: err.message
        }))
      });
    } else if (error instanceof BadRequestError) {
      res.status(400).json({
        status: 'error',
        message: error.message,
      });
    } else {
      res.status(500).json({
        status: 'error',
        message: error instanceof Error ? error.message : 'An unknown error occurred',
      });
    }
  }
};

// Update a tax rate
export const updateTaxRate = async (req: RequestWithCompany, res: Response) => {
  try {
    if (!req.companyId) {
      return (res as ExtendedResponse).sendError(401, 'Unauthorized');
    }

    const { id } = req.params;
    const validatedData = taxRateSchema.parse(req.body);
    
    // Additional validation and update
    const taxRate = await TaxRateService.update(Number(id), req.companyId, validatedData);
    
    // Check if this is a request from job items tab (check headers)
    const suppressToast = req.headers['x-suppress-toast'] === 'true';
    const successMessage = req.headers['x-success-message'] as string;
    
    if (suppressToast) {
      (res as ExtendedResponse).successWithoutToast(taxRate);
    } else {
      (res as ExtendedResponse).successWithToast(taxRate, successMessage || 'Tax rate updated successfully');
    }
  } catch (error) {
    if (error instanceof NotFoundError) {
      (res as ExtendedResponse).sendError(404, error.message);
    } else if (error instanceof z.ZodError) {
      (res as ExtendedResponse).sendError(400, 'Validation error: ' + error.errors.map(e => e.message).join(', '));
    } else {
      (res as ExtendedResponse).sendError(500, error instanceof Error ? error.message : 'An unknown error occurred');
    }
  }
};

// Delete a tax rate
export const deleteTaxRate = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const existingTaxRate = await prisma.taxRate.findUnique({
      where: {
        id: Number(id),
      },
    });

    if (!existingTaxRate) {
      throw new NotFoundError(`Tax rate with ID ${id} not found`);
    }

    // Check if this tax rate is being used by any job items
    const jobItemsUsingTaxRate = await prisma.jobItem.count({
      where: {
        taxRateId: Number(id),
      },
    });

    if (jobItemsUsingTaxRate > 0) {
      // Instead of deleting, mark as inactive
      await prisma.taxRate.update({
        where: {
          id: Number(id),
        },
        data: {
          isActive: false,
        },
      });

      res.json({
        status: 'success',
        message: `Tax rate is in use by ${jobItemsUsingTaxRate} job items. It has been marked as inactive instead of being deleted.`,
      });
    } else {
      // Safe to delete
      await prisma.taxRate.delete({
        where: {
          id: Number(id),
        },
      });

      res.json({
        status: 'success',
        message: 'Tax rate deleted successfully',
      });
    }
  } catch (error) {
    if (error instanceof NotFoundError) {
      res.status(404).json({
        status: 'error',
        message: error.message,
      });
    } else {
      res.status(500).json({
        status: 'error',
        message: error instanceof Error ? error.message : 'An unknown error occurred',
      });
    }
  }
};
