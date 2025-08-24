import { Request, Response } from 'express';
import { JobItemService, JobItemCreateInput, JobItemUpdateInput } from '../services/jobItem.service';
import { BadRequestError } from '../errors/bad-request-error';
import { NotFoundError } from '../errors/not-found-error';
import { ExtendedResponse } from '../middleware/responseHandler';

export class JobItemController {
  private static jobItemService = new JobItemService();

  /**
   * Get all job items for a job
   * GET /api/jobs/:jobId/items
   */
  static async getJobItems(req: Request, res: Response) {
    try {
      const jobId = parseInt(req.params.jobId);
      
      if (isNaN(jobId)) {
        throw new BadRequestError('Invalid job ID');
      }

      const jobItems = await JobItemController.jobItemService.getJobItems(jobId);
      const extendedRes = res as ExtendedResponse;
      return extendedRes.successWithoutToast(jobItems);
      
    } catch (error) {
      const extendedRes = res as ExtendedResponse;
      console.error('Error getting job items:', error);
      
      if (error instanceof NotFoundError) {
        return extendedRes.sendError(404, error.message);
      }
      
      return extendedRes.sendError(500, 'Error fetching job items');
    }
  }

  /**
   * Add a new job item
   * POST /api/jobs/:jobId/items
   */
  static async createJobItem(req: Request, res: Response) {
    try {
      const jobId = parseInt(req.params.jobId);
      
      if (isNaN(jobId)) {
        throw new BadRequestError('Invalid job ID');
      }

      const data: JobItemCreateInput = {
        ...req.body,
        jobId
      };

      const jobItem = await JobItemController.jobItemService.addJobItem(data);
      
      const extendedRes = res as ExtendedResponse;
      const suppressToast = req.headers['x-suppress-toast'] === 'true';
      
      if (suppressToast) {
        return extendedRes.successWithoutToast(jobItem);
      } else {
        return extendedRes.successWithToast(jobItem, 'Item added successfully');
      }
    } catch (error) {
      console.error('Error creating job item:', error);
      const extendedRes = res as ExtendedResponse;
      
      if (error instanceof BadRequestError) {
        return extendedRes.sendError(400, error.message);
      }
      return extendedRes.sendError(500, 'Error creating job item');
    }
  }

  /**
   * Update a job item
   * PUT /api/jobs/items/:id
   */
  static async updateJobItem(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        throw new BadRequestError('Invalid job item ID');
      }

      const data: JobItemUpdateInput = req.body;
      const jobItem = await JobItemController.jobItemService.updateJobItem(id, data);
      
      const extendedRes = res as ExtendedResponse;
      const suppressToast = req.headers['x-suppress-toast'] === 'true';
      
      if (suppressToast) {
        return extendedRes.successWithoutToast(jobItem);
      } else {
        return extendedRes.successWithToast(jobItem, 'Item updated successfully');
      }
    } catch (error) {
      console.error('Error updating job item:', error);
      const extendedRes = res as ExtendedResponse;
      
      if (error instanceof NotFoundError) {
        return extendedRes.sendError(404, error.message);
      }
      if (error instanceof BadRequestError) {
        return extendedRes.sendError(400, error.message);
      }
      return extendedRes.sendError(500, 'Error updating job item');
    }
  }

  /**
   * Delete a job item
   * DELETE /api/jobs/items/:id
   */
  static async deleteJobItem(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        throw new BadRequestError('Invalid job item ID');
      }

      const result = await JobItemController.jobItemService.deleteJobItem(id);
      
      const extendedRes = res as ExtendedResponse;
      const suppressToast = req.headers['x-suppress-toast'] === 'true';
      
      if (suppressToast) {
        return extendedRes.successWithoutToast(result);
      } else {
        return extendedRes.successWithToast(result, 'Item deleted successfully');
      }
    } catch (error) {
      console.error('Error deleting job item:', error);
      const extendedRes = res as ExtendedResponse;
      
      if (error instanceof NotFoundError) {
        return extendedRes.sendError(404, error.message);
      }
      return extendedRes.sendError(500, 'Error deleting job item');
    }
  }

  /**
   * Get all job items for a job by job number
   * GET /api/jobs/number/:jobNumber/items
   */
  static async getJobItemsByJobNumber(req: Request, res: Response) {
    try {
      // Access company ID from the RequestWithCompany extension
      const companyId = (req as any).companyId;
      
      if (!companyId) {
        throw new BadRequestError('Company ID is required');
      }
      
      const jobNumber = parseInt(req.params.jobNumber);
      
      if (isNaN(jobNumber)) {
        throw new BadRequestError('Invalid job number');
      }

      // Find the job by job number to get the database ID
      const job = await import('../services/job.service').then(module => 
        module.JobService.findByJobNumber(jobNumber, companyId)
      );
      
      if (!job) {
        throw new NotFoundError('Job not found');
      }

      const jobItems = await JobItemController.jobItemService.getJobItems(job.id);
      const extendedRes = res as ExtendedResponse;
      return extendedRes.successWithoutToast(jobItems);
      
    } catch (error) {
      const extendedRes = res as ExtendedResponse;
      console.error('Error getting job items by job number:', error);
      
      if (error instanceof NotFoundError) {
        return extendedRes.sendError(404, error.message);
      }
      
      if (error instanceof BadRequestError) {
        return extendedRes.sendError(400, error.message);
      }
      
      return extendedRes.sendError(500, 'Error fetching job items');
    }
  }

  /**
   * Add a new job item using job number
   * POST /api/jobs/number/:jobNumber/items
   */
  static async createJobItemByJobNumber(req: Request, res: Response) {
    try {
      // Access company ID from the RequestWithCompany extension
      const companyId = (req as any).companyId;
      
      if (!companyId) {
        throw new BadRequestError('Company ID is required');
      }
      
      const jobNumber = parseInt(req.params.jobNumber);
      
      if (isNaN(jobNumber)) {
        throw new BadRequestError('Invalid job number');
      }

      // Find the job by job number to get the database ID
      const job = await import('../services/job.service').then(module => 
        module.JobService.findByJobNumber(jobNumber, companyId)
      );
      
      if (!job) {
        throw new NotFoundError('Job not found');
      }

      const data: JobItemCreateInput = {
        ...req.body,
        jobId: job.id
      };

      const jobItem = await JobItemController.jobItemService.addJobItem(data);
      
      const extendedRes = res as ExtendedResponse;
      const suppressToast = req.headers['x-suppress-toast'] === 'true';
      
      if (suppressToast) {
        return extendedRes.successWithoutToast(jobItem);
      } else {
        return extendedRes.successWithToast(jobItem, 'Item added successfully');
      }
    } catch (error) {
      console.error('Error creating job item by job number:', error);
      const extendedRes = res as ExtendedResponse;
      
      if (error instanceof NotFoundError) {
        return extendedRes.sendError(404, error.message);
      }
      
      if (error instanceof BadRequestError) {
        return extendedRes.sendError(400, error.message);
      }
      
      return extendedRes.sendError(500, 'Error creating job item');
    }
  }
}
