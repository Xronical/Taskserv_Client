import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { RequestWithCompany } from '../types/custom';
import { ExtendedResponse } from '../middleware/responseHandler';
import { JobService } from '../services/job.service';

// Create a direct instance for this controller to avoid any dependency issues
const prisma = new PrismaClient();

/**
 * Check if a job has any invoices
 */
export const checkJobInvoice = async (req: RequestWithCompany, res: Response) => {
  try {
    const jobId = parseInt(req.params.jobId);
    const extendedRes = res as ExtendedResponse;
    
    if (!req.companyId) {
      return extendedRes.sendError(401, 'Unauthorized');
    }
    
    if (isNaN(jobId)) {
      return extendedRes.sendError(400, 'Invalid job ID');
    }
    
    console.log(`Checking if job #${jobId} has invoices for company #${req.companyId}`);

    // Check if job exists and belongs to the company
    const job = await prisma.job.findFirst({
      where: {
        id: jobId,
        companyId: req.companyId
      }
    });

    if (!job) {
      return extendedRes.sendError(404, 'Job not found');
    }    // Find invoices for this job
    const invoices = await prisma.invoice.findMany({
      where: {
        jobId,
        companyId: req.companyId
      },
      orderBy: {
        id: 'desc'
      }
    });

    console.log(`Found ${invoices.length} invoices for job #${jobId}`);    return extendedRes.successWithoutToast({
      hasInvoice: invoices.length > 0,
      invoiceId: invoices.length > 0 ? invoices[0].id : null,
      invoiceCount: invoices.length
    });
  } catch (error) {
    console.error('Error checking job invoice:', error);
    const extendedRes = res as ExtendedResponse;
    return extendedRes.sendError(500, 'Failed to check job invoice');
  }
};

/**
 * Check if a job has any invoices by job number
 */
export const checkJobInvoiceByJobNumber = async (req: RequestWithCompany, res: Response) => {
  try {
    const jobNumber = parseInt(req.params.jobNumber);
    const extendedRes = res as ExtendedResponse;
    
    if (!req.companyId) {
      return extendedRes.sendError(401, 'Unauthorized');
    }
    
    if (isNaN(jobNumber)) {
      return extendedRes.sendError(400, 'Invalid job number');
    }
    
    console.log(`Checking if job number #${jobNumber} has invoices for company #${req.companyId}`);

    // Find job by job number
    const job = await JobService.findByJobNumber(jobNumber, req.companyId);

    if (!job) {
      return extendedRes.sendError(404, 'Job not found');
    }    
    
    // Find invoices for this job
    const invoices = await prisma.invoice.findMany({
      where: {
        jobId: job.id,
        companyId: req.companyId
      },
      orderBy: {
        id: 'desc'
      }
    });

    console.log(`Found ${invoices.length} invoices for job number #${jobNumber} (ID: ${job.id})`);    
    
    return extendedRes.successWithoutToast({
      hasInvoice: invoices.length > 0,
      invoiceId: invoices.length > 0 ? invoices[0].id : null,
      invoiceCount: invoices.length
    });
  } catch (error) {
    console.error('Error checking job invoice by job number:', error);
    const extendedRes = res as ExtendedResponse;
    return extendedRes.sendError(500, 'Failed to check job invoice');
  }
};
