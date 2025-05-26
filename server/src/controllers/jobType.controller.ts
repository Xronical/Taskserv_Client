import { RequestWithCompany } from '../types/custom';
import { Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { z } from 'zod';

const jobTypeSchema = z.object({
  name: z.string().min(2),
  duration: z.number().min(0).default(60),
  displayOrder: z.number().min(0).default(0),
  isActive: z.boolean().default(true)
});

export class JobTypeController {
  static async getAll(req: RequestWithCompany, res: Response, next: NextFunction) {
    try {
      if (!req.companyId) {
        res.status(401).json({ 
          status: 'error',
          message: 'Unauthorized - Company context required' 
        });
        return next();
      }

      const jobTypes = await prisma.jobType.findMany({
        where: { 
          companyId: req.companyId
        },
        orderBy: { displayOrder: 'asc' },
        select: {
          id: true,
          name: true,
          duration: true,
          displayOrder: true,
          isActive: true
        }
      });

      res.json({
        status: 'success',
        data: jobTypes
      });
      return next();
    } catch (error) {
      console.error('Error fetching job types:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to fetch job types'
      });
      return next();
    }
  }

  static async create(req: RequestWithCompany, res: Response, next: NextFunction) {
    try {
      if (!req.companyId) {
        res.status(401).json({
          status: 'error',
          message: 'Unauthorized - Company context required'
        });
        return next();
      }

      const validatedData = jobTypeSchema.parse(req.body);

      const jobType = await prisma.jobType.create({
        data: {
          ...validatedData,
          companyId: req.companyId
        }
      });

      res.status(201).json({
        status: 'success',
        data: jobType
      });
      return next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({
          status: 'error',
          message: 'Validation error',
          errors: error.errors
        });
        return next();
      }
      console.error('Error creating job type:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to create job type'
      });
      return next();
    }
  }

  static async update(req: RequestWithCompany, res: Response, next: NextFunction) {
    try {
      if (!req.companyId) {
        res.status(401).json({
          status: 'error',
          message: 'Unauthorized - Company context required'
        });
        return next();
      }

      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        res.status(400).json({
          status: 'error',
          message: 'Invalid job type ID'
        });
        return next();
      }

      const validatedData = jobTypeSchema.partial().parse(req.body);

      const jobType = await prisma.jobType.update({
        where: {
          id,
          companyId: req.companyId
        },
        data: validatedData
      });

      res.json({
        status: 'success',
        data: jobType
      });
      return next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({
          status: 'error',
          message: 'Validation error',
          errors: error.errors
        });
        return next();
      }
      console.error('Error updating job type:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to update job type'
      });
      return next();
    }
  }

  static async delete(req: RequestWithCompany, res: Response, next: NextFunction) {
    try {
      if (!req.companyId) {
        res.status(401).json({
          status: 'error',
          message: 'Unauthorized - Company context required'
        });
        return next();
      }

      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        res.status(400).json({
          status: 'error',
          message: 'Invalid job type ID'
        });
        return next();
      }

      // Instead of deleting, we'll just set isActive to false
      await prisma.jobType.update({
        where: {
          id,
          companyId: req.companyId
        },
        data: {
          isActive: false
        }
      });

      res.json({
        status: 'success',
        message: 'Job type deleted successfully'
      });
      return next();
    } catch (error) {
      console.error('Error deleting job type:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to delete job type'
      });
      return next();
    }
  }
}
