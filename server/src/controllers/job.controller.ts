import { Request, Response } from 'express';
import { z } from 'zod';
import { JobService } from '../services/job.service';
import { Job, JobStatus } from '@prisma/client';
import { RequestWithCompany } from '../types/custom';
import { JobItemService } from '../services/jobItem.service';
import { ExtendedResponse } from '../middleware/responseHandler';
import { prisma } from '../config/prisma';

const jobSchema = z.object({
  title: z.string().min(2),
  description: z.string().optional().nullable(),
  status: z.nativeEnum(JobStatus).optional(),
  scheduledAt: z.string().datetime().optional().nullable(),
  endTime: z.string().datetime().optional().nullable(),
  clientId: z.number(),
  jobTypeId: z.number().optional().nullable(),
  userId: z.number().optional().nullable(),
  estimateId: z.number().optional().nullable(),
  source: z.string().optional().nullable(),
  tags: z.array(z.string()).optional(),
  // Job-specific location fields
  jobAddress: z.string().optional().nullable(),
  jobUnit: z.string().optional().nullable(),
  jobCity: z.string().optional().nullable(),
  jobState: z.string().optional().nullable(),
  jobZipCode: z.string().optional().nullable(),
  jobCountry: z.string().optional().nullable(),
  // Job-specific contact fields
  jobContactName: z.string().optional().nullable(),
  jobContactPhone: z.string().optional().nullable(),
  jobContactEmail: z.string().optional().nullable(),
  // Financial fields
  subtotal: z.number().optional(),
  tax: z.number().optional(),
  total: z.number().optional(),
  balance: z.number().optional(),
  taxRateId: z.number().optional().nullable()
});

const jobStatusSchema = z.object({
  status: z.nativeEnum(JobStatus)
});

type JobInput = z.infer<typeof jobSchema>;

export class JobController {  static async create(req: RequestWithCompany, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      // Log the request body for debugging
      console.log('Job creation request body:', JSON.stringify(req.body, null, 2));

      const validatedData = jobSchema.parse(req.body) as JobInput;
      
      // Process null values to undefined for API compatibility
      const processedData = {
        ...validatedData,
        description: validatedData.description || undefined,
        jobTypeId: validatedData.jobTypeId === null ? undefined : validatedData.jobTypeId,
        userId: validatedData.userId === null ? undefined : validatedData.userId,
        estimateId: validatedData.estimateId === null ? undefined : validatedData.estimateId,
      };
      
      // If estimate ID is provided, create job from estimate
      if (processedData.estimateId) {
        const job = await JobService.createFromEstimate(processedData.estimateId, req.companyId);
        return res.status(201).json(job);
      }      // Otherwise create normal job
      const job = await JobService.create({
        title: processedData.title,
        description: processedData.description, 
        status: processedData.status,
        scheduledAt: processedData.scheduledAt ? new Date(processedData.scheduledAt) : undefined,
        endTime: processedData.endTime ? new Date(processedData.endTime) : undefined,
        clientId: processedData.clientId,
        jobTypeId: processedData.jobTypeId,
        userId: processedData.userId,
        companyId: req.companyId,
        source: processedData.source || undefined,
        tags: processedData.tags,
        // Job-specific location fields
        jobAddress: processedData.jobAddress || undefined,
        jobUnit: processedData.jobUnit || undefined,
        jobCity: processedData.jobCity || undefined,
        jobState: processedData.jobState || undefined,
        jobZipCode: processedData.jobZipCode || undefined,
        jobCountry: processedData.jobCountry || undefined,
        // Job-specific contact fields
        jobContactName: processedData.jobContactName || undefined,
        jobContactPhone: processedData.jobContactPhone || undefined,
        jobContactEmail: processedData.jobContactEmail || undefined
      });
      
      res.status(201).json(job);
    } catch (error) {
      if (error instanceof z.ZodError) {
        console.error('Job creation validation error:', error.errors);
        return res.status(400).json({ 
          message: 'Validation error', 
          errors: error.errors.map(err => ({
            path: err.path,
            message: err.message
          }))
        });
      }
      const message = error instanceof Error ? error.message : 'An error occurred';
      console.error('Job creation error:', message);
      res.status(400).json({ message });
    }
  }

  static async findAll(req: RequestWithCompany, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const filters: {
        status?: JobStatus;
        technicianId?: number;
      } = {};

      if (req.query.status) {
        const status = req.query.status as string;
        if (Object.values(JobStatus).includes(status as JobStatus)) {
          filters.status = status as JobStatus;
        }
      }

      if (req.query.technicianId) {
        const techId = parseInt(req.query.technicianId as string);
        if (!isNaN(techId)) {
          filters.technicianId = techId;
        }
      }

      const jobs = await JobService.findAll(req.companyId, filters);
      res.json(jobs);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(500).json({ message });
    }
  }  static async findById(req: RequestWithCompany, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: 'Invalid job ID' });
      }      console.log(`Fetching job with ID: ${id} for company ID: ${req.companyId}`);
      const job = await JobService.findById(id, req.companyId);
      
      if (!job) {
        return res.status(404).json({ message: 'Job not found' });
      }

      // Enhanced debugging for job items
      const jobWithItems = job as any;
      console.log(`Job found: ${job.title}, Has items: ${jobWithItems.items?.length || 0}`);
      
      if (jobWithItems.items && jobWithItems.items.length > 0) {
        console.log(`First job item: ${JSON.stringify({
          id: jobWithItems.items[0].id,
          name: jobWithItems.items[0].name,
          price: jobWithItems.items[0].price,
          hasTaxRate: !!jobWithItems.items[0].taxRate
        })}`);
      } else {
        console.log('Job has no items, will need to fetch them separately');
      }
      
      res.json(job);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      console.error('Error fetching job by ID:', error);
      res.status(500).json({ message });
    }
  }

  static async update(req: RequestWithCompany, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: 'Invalid job ID' });
      }
      const validatedData = jobSchema.partial().parse(req.body) as Partial<JobInput>;
        // Process null values to undefined for API compatibility
      const processedData = {
        ...(validatedData.title && { title: validatedData.title }),
        ...(validatedData.description !== undefined && { description: validatedData.description || undefined }),
        ...(validatedData.status && { status: validatedData.status }),
        ...(validatedData.scheduledAt && { scheduledAt: new Date(validatedData.scheduledAt) }),
        ...(validatedData.endTime && { endTime: new Date(validatedData.endTime) }),
        ...(validatedData.clientId && { clientId: validatedData.clientId }),        ...(validatedData.jobTypeId !== undefined && { 
          jobTypeId: validatedData.jobTypeId === null ? undefined : validatedData.jobTypeId 
        }),        // Explicitly add taxRateId to the data if it's provided
        ...(validatedData.taxRateId !== undefined && { 
          taxRateId: validatedData.taxRateId === null ? undefined : validatedData.taxRateId 
        }),
        // Add source field
        ...(validatedData.source !== undefined && { source: validatedData.source || undefined }),
        // Financial fields
        ...(validatedData.subtotal !== undefined && { subtotal: validatedData.subtotal }),
        ...(validatedData.tax !== undefined && { tax: validatedData.tax }),
        ...(validatedData.total !== undefined && { total: validatedData.total }),
        ...(validatedData.balance !== undefined && { balance: validatedData.balance }),
        // Job-specific location fields
        ...(validatedData.jobAddress !== undefined && { jobAddress: validatedData.jobAddress || undefined }),
        ...(validatedData.jobUnit !== undefined && { jobUnit: validatedData.jobUnit || undefined }),
        ...(validatedData.jobCity !== undefined && { jobCity: validatedData.jobCity || undefined }),
        ...(validatedData.jobState !== undefined && { jobState: validatedData.jobState || undefined }),
        ...(validatedData.jobZipCode !== undefined && { jobZipCode: validatedData.jobZipCode || undefined }),
        ...(validatedData.jobCountry !== undefined && { jobCountry: validatedData.jobCountry || undefined }),
        // Job-specific contact fields
        // Handle contact fields - preserve empty strings but convert null to undefined
        ...(validatedData.jobContactName !== undefined && { jobContactName: validatedData.jobContactName ?? undefined }),
        ...(validatedData.jobContactPhone !== undefined && { jobContactPhone: validatedData.jobContactPhone ?? undefined }),
        ...(validatedData.jobContactEmail !== undefined && { jobContactEmail: validatedData.jobContactEmail ?? undefined })
      };
      
      const job = await JobService.update(id, req.companyId, processedData);      // If taxRateId is being updated, update all taxable items
      if (processedData.taxRateId !== undefined) {
        const jobItemService = new JobItemService();
        await jobItemService.updateAllItemsTaxRate(id, processedData.taxRateId!);
      }

      const suppressToast = req.headers['x-suppress-toast'] === 'true';
      const extendedRes = res as ExtendedResponse;
      
      if (suppressToast) {
        extendedRes.successWithoutToast(job);
      } else {
        extendedRes.successWithToast(job, 'Job updated successfully');
      }
    } catch (error) {      const extendedRes = res as ExtendedResponse;
      if (error instanceof z.ZodError) {
        console.error('Job update validation error:', error.errors);
        return extendedRes.sendError(400, 'Validation error');
      }
      const message = error instanceof Error ? error.message : 'An error occurred';
      console.error('Job update error:', message);
      extendedRes.sendError(400, message);
    }
  }

  static async updateStatus(req: RequestWithCompany, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: 'Invalid job ID' });
      }

      const { status } = jobStatusSchema.parse(req.body);
      const job = await JobService.updateStatus(id, req.companyId, status);
      res.json(job);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ errors: error.errors });
      }
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(400).json({ message });
    }
  }

  static async delete(req: RequestWithCompany, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: 'Invalid job ID' });
      }

      await JobService.delete(id, req.companyId);
      res.status(204).send();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(500).json({ message });
    }
  }  static async getMetrics(req: RequestWithCompany, res: ExtendedResponse) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      // Get all open jobs
      const openJobs: Job[] = await prisma.job.findMany({
        where: {
          companyId: req.companyId,
          status: {
            in: [
              JobStatus.InProgress,
              JobStatus.Pending,
              JobStatus.WaitingOnParts,
              JobStatus.AwaitingApproval,
              JobStatus.Unscheduled
            ]
          }
        }
      });

      // Get total jobs count
      const totalJobs = await prisma.job.count({
        where: {
          companyId: req.companyId
        }
      });

      // Get pending estimates count
      const estimatesPending = await prisma.estimate.count({
        where: {
          companyId: req.companyId,
          status: 'Pending'
        }
      });      // Count invoices with unpaid balance
      const overdueInvoices = await prisma.invoice.count({
        where: {
          companyId: req.companyId,
          balance: {
            gt: 0
          }
        }
      });

      const metrics = {
        openJobs: openJobs.length,
        totalJobs,
        estimatesPending,
        overdueInvoices,
        details: {
          inProgress: openJobs.filter(job => job.status === JobStatus.InProgress).length,
          pending: openJobs.filter(job => job.status === JobStatus.Pending).length,
          waitingOnParts: openJobs.filter(job => job.status === JobStatus.WaitingOnParts).length,
          awaitingApproval: openJobs.filter(job => job.status === JobStatus.AwaitingApproval).length,
          unscheduled: openJobs.filter(job => job.status === JobStatus.Unscheduled).length
        }
      };

      res.locals.data = metrics;
      return res.status(200).json(res.locals);
    } catch (error) {
      console.error('Error getting job metrics:', error);
      return res.status(500).json({ message: 'Failed to get job metrics' });
    }
  }
}
