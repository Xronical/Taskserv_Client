import { Router, RequestHandler } from 'express';
import { JobController } from '../controllers/job.controller';
import { JobItemController } from '../controllers/jobItem.controller';
import { FileAttachmentController } from '../controllers/fileAttachment.controller';
import { authenticateUser } from '../middleware/auth';
import { responseHandler } from '../middleware/responseHandler';
import { auditLog } from '../middleware/auditLog';
import { checkJobInvoice, checkJobInvoiceByJobNumber } from '../controllers/jobInvoice.controller';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

// Helper function to safely cast controller functions to RequestHandler
const asHandler = (fn: any): RequestHandler => fn as unknown as RequestHandler;

const router = Router();

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    // Store files in an uploads directory
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    // Generate a unique filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage: storage });

// Apply middleware
router.use(asHandler(authenticateUser));
router.use(asHandler(responseHandler));

// Job routes
// Add metrics endpoint first so it doesn't conflict with :id parameter
router.get('/metrics', asHandler(JobController.getMetrics));
router.post('/', asHandler(auditLog('JOB_CREATED', 'Job')), asHandler(JobController.create));
router.get('/', asHandler(JobController.findAll));
// Add check-invoice route before the :id route to avoid conflicts
router.get('/:jobId/check-invoice', asHandler(checkJobInvoice));
// Add route to get estimates for a job
router.get('/:jobId/estimates', asHandler(JobController.getJobEstimates));

// Job number-based routes (company-isolated numbering)
router.get('/number/:jobNumber', asHandler(JobController.findByJobNumber));
router.put('/number/:jobNumber', asHandler(auditLog('JOB_UPDATED', 'Job')), asHandler(JobController.updateByJobNumber));
router.patch('/number/:jobNumber/status', asHandler(auditLog('JOB_STATUS_UPDATED', 'Job')), asHandler(JobController.updateStatusByJobNumber));
router.delete('/number/:jobNumber', asHandler(auditLog('JOB_DELETED', 'Job')), asHandler(JobController.deleteByJobNumber));
// Job number-based sub-resource routes
router.get('/number/:jobNumber/check-invoice', asHandler(checkJobInvoiceByJobNumber));
router.get('/number/:jobNumber/estimates', asHandler(JobController.getJobEstimatesByJobNumber));

// Original ID-based routes (maintained for backward compatibility)
router.get('/:id', asHandler(JobController.findById));
router.put('/:id', asHandler(auditLog('JOB_UPDATED', 'Job')), asHandler(JobController.update));
router.patch('/:id/status', asHandler(auditLog('JOB_STATUS_UPDATED', 'Job')), asHandler(JobController.updateStatus));
router.delete('/:id', asHandler(auditLog('JOB_DELETED', 'Job')), asHandler(JobController.delete));

// Attachment routes
router.get('/:jobId/attachments', asHandler(FileAttachmentController.findAllByJobId));
router.post('/:jobId/attachments', asHandler(auditLog('JOB_ATTACHMENT_ADDED', 'JobAttachment')), upload.array('files'), asHandler(FileAttachmentController.create));

// Job number-based attachment routes
router.get('/number/:jobNumber/attachments', asHandler(FileAttachmentController.findAllByJobNumber));
router.post('/number/:jobNumber/attachments', asHandler(auditLog('JOB_ATTACHMENT_ADDED', 'JobAttachment')), upload.array('files'), asHandler(FileAttachmentController.createByJobNumber));

// Job item routes
router.get('/:jobId/items', asHandler(JobItemController.getJobItems));
router.post('/:jobId/items', asHandler(auditLog('JOB_ITEM_CREATED', 'JobItem')), asHandler(JobItemController.createJobItem));
router.put('/items/:id', asHandler(auditLog('JOB_ITEM_UPDATED', 'JobItem')), asHandler(JobItemController.updateJobItem));
router.delete('/items/:id', asHandler(auditLog('JOB_ITEM_DELETED', 'JobItem')), asHandler(JobItemController.deleteJobItem));

// Job number-based item routes
router.get('/number/:jobNumber/items', asHandler(JobItemController.getJobItemsByJobNumber));
router.post('/number/:jobNumber/items', asHandler(auditLog('JOB_ITEM_CREATED', 'JobItem')), asHandler(JobItemController.createJobItemByJobNumber));

export default router;
