"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const job_controller_1 = require("../controllers/job.controller");
const jobItem_controller_1 = require("../controllers/jobItem.controller");
const fileAttachment_controller_1 = require("../controllers/fileAttachment.controller");
const auth_1 = require("../middleware/auth");
const responseHandler_1 = require("../middleware/responseHandler");
const auditLog_1 = require("../middleware/auditLog");
const jobInvoice_controller_1 = require("../controllers/jobInvoice.controller");
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
// Helper function to safely cast controller functions to RequestHandler
const asHandler = (fn) => fn;
const router = (0, express_1.Router)();
// Create uploads directory if it doesn't exist
const uploadsDir = path_1.default.join(__dirname, '../../uploads');
if (!fs_1.default.existsSync(uploadsDir)) {
    fs_1.default.mkdirSync(uploadsDir, { recursive: true });
}
// Configure multer for file uploads
const storage = multer_1.default.diskStorage({
    destination: function (req, file, cb) {
        // Store files in an uploads directory
        cb(null, uploadsDir);
    },
    filename: function (req, file, cb) {
        // Generate a unique filename
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path_1.default.extname(file.originalname));
    }
});
const upload = (0, multer_1.default)({ storage: storage });
// Apply middleware
router.use(asHandler(auth_1.authenticateUser));
router.use(asHandler(responseHandler_1.responseHandler));
// Job routes
// Add metrics endpoint first so it doesn't conflict with :id parameter
router.get('/metrics', asHandler(job_controller_1.JobController.getMetrics));
router.post('/', asHandler((0, auditLog_1.auditLog)('JOB_CREATED', 'Job')), asHandler(job_controller_1.JobController.create));
router.get('/', asHandler(job_controller_1.JobController.findAll));
// Add check-invoice route before the :id route to avoid conflicts
router.get('/:jobId/check-invoice', asHandler(jobInvoice_controller_1.checkJobInvoice));
// Add route to get estimates for a job
router.get('/:jobId/estimates', asHandler(job_controller_1.JobController.getJobEstimates));
// Job number-based routes (company-isolated numbering)
router.get('/number/:jobNumber', asHandler(job_controller_1.JobController.findByJobNumber));
router.put('/number/:jobNumber', asHandler((0, auditLog_1.auditLog)('JOB_UPDATED', 'Job')), asHandler(job_controller_1.JobController.updateByJobNumber));
router.patch('/number/:jobNumber/status', asHandler((0, auditLog_1.auditLog)('JOB_STATUS_UPDATED', 'Job')), asHandler(job_controller_1.JobController.updateStatusByJobNumber));
router.delete('/number/:jobNumber', asHandler((0, auditLog_1.auditLog)('JOB_DELETED', 'Job')), asHandler(job_controller_1.JobController.deleteByJobNumber));
// Job number-based sub-resource routes
router.get('/number/:jobNumber/check-invoice', asHandler(jobInvoice_controller_1.checkJobInvoiceByJobNumber));
router.get('/number/:jobNumber/estimates', asHandler(job_controller_1.JobController.getJobEstimatesByJobNumber));
// Original ID-based routes (maintained for backward compatibility)
router.get('/:id', asHandler(job_controller_1.JobController.findById));
router.put('/:id', asHandler((0, auditLog_1.auditLog)('JOB_UPDATED', 'Job')), asHandler(job_controller_1.JobController.update));
router.patch('/:id/status', asHandler((0, auditLog_1.auditLog)('JOB_STATUS_UPDATED', 'Job')), asHandler(job_controller_1.JobController.updateStatus));
router.delete('/:id', asHandler((0, auditLog_1.auditLog)('JOB_DELETED', 'Job')), asHandler(job_controller_1.JobController.delete));
// Attachment routes
router.get('/:jobId/attachments', asHandler(fileAttachment_controller_1.FileAttachmentController.findAllByJobId));
router.post('/:jobId/attachments', asHandler((0, auditLog_1.auditLog)('JOB_ATTACHMENT_ADDED', 'JobAttachment')), upload.array('files'), asHandler(fileAttachment_controller_1.FileAttachmentController.create));
// Job number-based attachment routes
router.get('/number/:jobNumber/attachments', asHandler(fileAttachment_controller_1.FileAttachmentController.findAllByJobNumber));
router.post('/number/:jobNumber/attachments', asHandler((0, auditLog_1.auditLog)('JOB_ATTACHMENT_ADDED', 'JobAttachment')), upload.array('files'), asHandler(fileAttachment_controller_1.FileAttachmentController.createByJobNumber));
// Job item routes
router.get('/:jobId/items', asHandler(jobItem_controller_1.JobItemController.getJobItems));
router.post('/:jobId/items', asHandler((0, auditLog_1.auditLog)('JOB_ITEM_CREATED', 'JobItem')), asHandler(jobItem_controller_1.JobItemController.createJobItem));
router.put('/items/:id', asHandler((0, auditLog_1.auditLog)('JOB_ITEM_UPDATED', 'JobItem')), asHandler(jobItem_controller_1.JobItemController.updateJobItem));
router.delete('/items/:id', asHandler((0, auditLog_1.auditLog)('JOB_ITEM_DELETED', 'JobItem')), asHandler(jobItem_controller_1.JobItemController.deleteJobItem));
// Job number-based item routes
router.get('/number/:jobNumber/items', asHandler(jobItem_controller_1.JobItemController.getJobItemsByJobNumber));
router.post('/number/:jobNumber/items', asHandler((0, auditLog_1.auditLog)('JOB_ITEM_CREATED', 'JobItem')), asHandler(jobItem_controller_1.JobItemController.createJobItemByJobNumber));
exports.default = router;
