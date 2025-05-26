import { Router, RequestHandler } from 'express';
import { JobController } from '../controllers/job.controller';
import { JobItemController } from '../controllers/jobItem.controller';
import { FileAttachmentController } from '../controllers/fileAttachment.controller';
import { authenticateUser } from '../middleware/auth';
import { responseHandler } from '../middleware/responseHandler';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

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
router.use(authenticateUser as RequestHandler);
router.use(responseHandler as RequestHandler);

// Job routes
// Add metrics endpoint first so it doesn't conflict with :id parameter
router.get('/metrics', JobController.getMetrics as RequestHandler);
router.post('/', JobController.create as RequestHandler);
router.get('/', JobController.findAll as RequestHandler);
router.get('/:id', JobController.findById as RequestHandler);
router.put('/:id', JobController.update as RequestHandler);
router.patch('/:id/status', JobController.updateStatus as RequestHandler);
router.delete('/:id', JobController.delete as RequestHandler);

// Attachment routes
router.get('/:jobId/attachments', FileAttachmentController.findAllByJobId as RequestHandler);
router.post('/:jobId/attachments', upload.array('files'), FileAttachmentController.create as RequestHandler);

// Job item routes
router.get('/:jobId/items', JobItemController.getJobItems as RequestHandler);
router.post('/:jobId/items', JobItemController.createJobItem as RequestHandler);
router.put('/items/:id', JobItemController.updateJobItem as RequestHandler);
router.delete('/items/:id', JobItemController.deleteJobItem as RequestHandler);

export default router;
