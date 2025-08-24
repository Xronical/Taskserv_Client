import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { Job, JobStatus, InvoiceStatus, EstimateStatus } from '@prisma/client';
import { RequestWithCompany } from '../types/custom';
import { JobService } from '../services/job.service';
import { JobItemService } from '../services/jobItem.service';
import { ExtendedResponse } from '../middleware/responseHandler';

// Schema validation
const jobSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  status: z.nativeEnum(JobStatus).optional(),
  clientId: z.number(),
  jobTypeId: z.number().optional().nullable(),
  userId: z.number().optional().nullable(),
  source: z.string().optional().nullable(),
  scheduledAt: z.string().optional(),
  endTime: z.string().optional(),
  estimateId: z.number().optional(),
  tags: z.array(z.string()).optional(),
  // Financial fields
  subtotal: z.number().optional(),
  tax: z.number().optional(),
  total: z.number().optional(),
  balance: z.number().optional(),
  taxRateId: z.number().optional().nullable(),
  // Job-specific address fields
  jobAddress: z.string().optional().nullable(),
  jobUnit: z.string().optional().nullable(),
  jobCity: z.string().optional().nullable(),
  jobState: z.string().optional().nullable(),
  jobZipCode: z.string().optional().nullable(),
  jobCountry: z.string().optional().nullable(),
  // Job-specific contact fields
  jobContactName: z.string().optional().nullable(),
  jobContactPhone: z.string().optional().nullable(),
  jobContactEmail: z.string().optional().nullable()
});

const jobStatusSchema = z.object({
  status: z.nativeEnum(JobStatus)
});

type JobInput = z.infer<typeof jobSchema>;

export class JobController {
  static async create(req: RequestWithCompany, res: Response) {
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

      console.log('🔍 Jobs API - findAll called for company:', req.companyId);
      console.log('🔍 Jobs API - User info:', {
        userId: req.user?.id,
        userEmail: req.user?.email,
        userCompanyId: req.user?.companyId
      });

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

      console.log('🔍 Jobs API - Calling JobService.findAll with:', {
        companyId: req.companyId,
        filters
      });

      const jobs = await JobService.findAll(req.companyId, filters);
      
      console.log('🔍 Jobs API - JobService returned:', {
        totalJobs: jobs.length,
        jobNumbers: jobs.map(job => job.jobNumber).slice(0, 10), // First 10 job numbers
        hasJob5477: jobs.some(job => job.jobNumber === 5477),
        sampleJobs: jobs.slice(0, 3).map(job => ({
          id: job.id,
          jobNumber: job.jobNumber,
          title: job.title,
          clientId: job.clientId,
          companyId: (job as any).companyId
        }))
      });

      res.json(jobs);
    } catch (error) {
      console.error('🔍 Jobs API - Error in findAll:', error);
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

  static async findByJobNumber(req: RequestWithCompany, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const jobNumber = parseInt(req.params.jobNumber);
      if (isNaN(jobNumber)) {
        return res.status(400).json({ message: 'Invalid job number' });
      }

      console.log(`Fetching job with number: ${jobNumber} for company ID: ${req.companyId}`);
      const job = await JobService.findByJobNumber(jobNumber, req.companyId);
      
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
      console.error('Error fetching job by job number:', error);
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

      const validatedData = jobSchema.parse(req.body);
      
      // Process the data to handle undefined values correctly
      const processedData = {
        ...(validatedData.title && { title: validatedData.title }),
        ...(validatedData.description !== undefined && { description: validatedData.description || undefined }),
        ...(validatedData.status && { status: validatedData.status }),
        ...(validatedData.scheduledAt && { scheduledAt: new Date(validatedData.scheduledAt) }),
        ...(validatedData.endTime && { endTime: new Date(validatedData.endTime) }),
        ...(validatedData.clientId && { clientId: validatedData.clientId }),
        ...(validatedData.jobTypeId !== undefined && { 
          jobTypeId: validatedData.jobTypeId === null ? undefined : validatedData.jobTypeId 
        }),
        ...(validatedData.userId !== undefined && { 
          userId: validatedData.userId === null ? undefined : validatedData.userId 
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
        ...(validatedData.jobContactEmail !== undefined && { jobContactEmail: validatedData.jobContactEmail ?? undefined })      };
      
      const job = await JobService.update(id, req.companyId, processedData);
      
      // If taxRateId is being updated, update all taxable items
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

  static async updateByJobNumber(req: RequestWithCompany, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const jobNumber = parseInt(req.params.jobNumber);
      if (isNaN(jobNumber)) {
        return res.status(400).json({ message: 'Invalid job number' });
      }

      // First find the job by job number to get the database ID
      const job = await JobService.findByJobNumber(jobNumber, req.companyId);
      if (!job) {
        return res.status(404).json({ message: 'Job not found' });
      }

      const validatedData = jobSchema.parse(req.body);
      
      // Process the data to handle undefined values correctly
      const processedData = {
        ...(validatedData.title && { title: validatedData.title }),
        ...(validatedData.description !== undefined && { description: validatedData.description || undefined }),
        ...(validatedData.status && { status: validatedData.status }),
        ...(validatedData.scheduledAt && { scheduledAt: new Date(validatedData.scheduledAt) }),
        ...(validatedData.endTime && { endTime: new Date(validatedData.endTime) }),
        ...(validatedData.clientId && { clientId: validatedData.clientId }),
        ...(validatedData.jobTypeId !== undefined && { 
          jobTypeId: validatedData.jobTypeId === null ? undefined : validatedData.jobTypeId 
        }),
        ...(validatedData.userId !== undefined && { 
          userId: validatedData.userId === null ? undefined : validatedData.userId 
        }),
        // Explicitly add taxRateId to the data if it's provided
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
        ...(validatedData.jobContactName !== undefined && { jobContactName: validatedData.jobContactName ?? undefined }),
        ...(validatedData.jobContactPhone !== undefined && { jobContactPhone: validatedData.jobContactPhone ?? undefined }),
        ...(validatedData.jobContactEmail !== undefined && { jobContactEmail: validatedData.jobContactEmail ?? undefined })
      };
      
      const updatedJob = await JobService.update(job.id, req.companyId, processedData);
      
      // If taxRateId is being updated, update all taxable items
      if (processedData.taxRateId !== undefined) {
        const jobItemService = new JobItemService();
        await jobItemService.updateAllItemsTaxRate(job.id, processedData.taxRateId!);
      }

      const suppressToast = req.headers['x-suppress-toast'] === 'true';
      const extendedRes = res as ExtendedResponse;
      
      if (suppressToast) {
        extendedRes.successWithoutToast(updatedJob);
      } else {
        extendedRes.successWithToast(updatedJob, 'Job updated successfully');
      }
    } catch (error) {
      const extendedRes = res as ExtendedResponse;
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

  static async updateStatusByJobNumber(req: RequestWithCompany, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const jobNumber = parseInt(req.params.jobNumber);
      if (isNaN(jobNumber)) {
        return res.status(400).json({ message: 'Invalid job number' });
      }

      // First find the job by job number to get the database ID
      const job = await JobService.findByJobNumber(jobNumber, req.companyId);
      if (!job) {
        return res.status(404).json({ message: 'Job not found' });
      }

      const { status } = jobStatusSchema.parse(req.body);
      const updatedJob = await JobService.updateStatus(job.id, req.companyId, status);
      res.json(updatedJob);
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
  }

  static async deleteByJobNumber(req: RequestWithCompany, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const jobNumber = parseInt(req.params.jobNumber);
      if (isNaN(jobNumber)) {
        return res.status(400).json({ message: 'Invalid job number' });
      }

      // First find the job by job number to get the database ID
      const job = await JobService.findByJobNumber(jobNumber, req.companyId);
      if (!job) {
        return res.status(404).json({ message: 'Job not found' });
      }

      await JobService.delete(job.id, req.companyId);
      res.status(204).send();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(500).json({ message });
    }
  }  static async getMetrics(req: RequestWithCompany, res: ExtendedResponse) {
    try {
      console.log(`Fetching job metrics for company ID: ${req.companyId}`);
      
      if (!req.companyId) {
        return res.sendError(401, 'Unauthorized: Missing company ID');
      }
      
      // Count all jobs for the company
      const totalJobs = await prisma.job.count({
        where: { companyId: req.companyId }
      });
      
      // Count open jobs
      const openJobs = await prisma.job.findMany({
        where: {
          companyId: req.companyId,
          status: {
            notIn: [JobStatus.Completed, JobStatus.Cancelled]
          }
        }
      });
      
      // Count pending estimates
      const estimatesPending = await prisma.estimate.count({
        where: {
          companyId: req.companyId,
          status: {
            in: [EstimateStatus.Unsent, EstimateStatus.Pending]
          }
        }
      });

      // Count invoices with unpaid balance
      const overdueInvoices = await prisma.invoice.count({
        where: {
          companyId: req.companyId,
          balance: {
            gt: 0
          }
        }
      });
      
      // Calculate total tax collected from paid invoices
      let totalTaxCollected = 0;
      
      try {
        const completedInvoices = await prisma.invoice.findMany({
          where: {
            companyId: req.companyId,
            status: InvoiceStatus.Paid,
          },
          select: {
            tax: true,
            id: true,
            invoiceNumber: true
          }
        });

        console.log(`Found ${completedInvoices.length} completed invoices for tax calculation`);

        totalTaxCollected = completedInvoices.reduce((sum, invoice) => {
          const tax = invoice.tax || 0;
          return sum + tax;
        }, 0);
        
        console.log('Total tax collected:', totalTaxCollected);
      } catch (taxError) {
        console.error('Error calculating tax collected:', taxError);
        // Continue execution with totalTaxCollected = 0
      }

      const metrics = {
        openJobs: openJobs.length,
        totalJobs,
        estimatesPending,
        overdueInvoices,
        totalTaxCollected,
        details: {
          inProgress: openJobs.filter(job => job.status === JobStatus.InProgress).length,
          pending: openJobs.filter(job => job.status === JobStatus.Pending).length,
          waitingOnParts: openJobs.filter(job => job.status === JobStatus.WaitingOnParts).length,
          awaitingApproval: openJobs.filter(job => job.status === JobStatus.AwaitingApproval).length,
          unscheduled: openJobs.filter(job => job.status === JobStatus.Unscheduled).length
        }
      };

      console.log('Successfully generated metrics:', { ...metrics, details: '...' });
      res.successWithoutToast(metrics);
    } catch (error) {
      console.error('Error getting job metrics:', error);
      res.sendError(500, error instanceof Error ? error.message : 'Failed to get job metrics');
    }  }

  /**
   * Get all estimates associated with a job
   */
  static async getJobEstimates(req: RequestWithCompany, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const jobId = parseInt(req.params.jobId);
      
      if (isNaN(jobId)) {
        return res.status(400).json({ message: 'Invalid job ID' });
      }

      // First, check if the job exists and belongs to the company
      const job = await prisma.job.findFirst({
        where: {
          id: jobId,
          companyId: req.companyId
        }
      });

      if (!job) {
        return res.status(404).json({ message: 'Job not found' });
      }

      // Get estimates linked to this job
      const estimates = await prisma.estimate.findMany({
        where: {
          jobs: {
            some: {
              id: jobId
            }
          },
          companyId: req.companyId
        },
        orderBy: {
          createdAt: 'desc'
        }
      });

      return res.json(estimates);
    } catch (error) {
      console.error('Error fetching job estimates:', error);
      const message = error instanceof Error ? error.message : 'An error occurred';
      return res.status(500).json({ message });
    }
  }

  /**
   * Get all estimates associated with a job by job number
   */
  static async getJobEstimatesByJobNumber(req: RequestWithCompany, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const jobNumber = parseInt(req.params.jobNumber);
      if (isNaN(jobNumber)) {
        return res.status(400).json({ message: 'Invalid job number' });
      }

      // Find job by job number first
      const job = await JobService.findByJobNumber(jobNumber, req.companyId);
      if (!job) {
        return res.status(404).json({ message: 'Job not found' });
      }

      // Get estimates linked to this job
      const estimates = await prisma.estimate.findMany({
        where: {
          jobs: {
            some: {
              id: job.id
            }
          },
          companyId: req.companyId
        },
        orderBy: {
          createdAt: 'desc'
        }
      });

      return res.json(estimates);
    } catch (error) {
      console.error('Error fetching job estimates by job number:', error);
      const message = error instanceof Error ? error.message : 'An error occurred';
      return res.status(500).json({ message });
    }
  }
}
