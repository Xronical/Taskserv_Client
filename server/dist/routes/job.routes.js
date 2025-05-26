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
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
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
router.use(auth_1.authenticateUser);
router.use(responseHandler_1.responseHandler);
// Job routes
// Add metrics endpoint first so it doesn't conflict with :id parameter
router.get('/metrics', job_controller_1.JobController.getMetrics);
router.post('/', job_controller_1.JobController.create);
router.get('/', job_controller_1.JobController.findAll);
router.get('/:id', job_controller_1.JobController.findById);
router.put('/:id', job_controller_1.JobController.update);
router.patch('/:id/status', job_controller_1.JobController.updateStatus);
router.delete('/:id', job_controller_1.JobController.delete);
// Attachment routes
router.get('/:jobId/attachments', fileAttachment_controller_1.FileAttachmentController.findAllByJobId);
router.post('/:jobId/attachments', upload.array('files'), fileAttachment_controller_1.FileAttachmentController.create);
// Job item routes
router.get('/:jobId/items', jobItem_controller_1.JobItemController.getJobItems);
router.post('/:jobId/items', jobItem_controller_1.JobItemController.createJobItem);
router.put('/items/:id', jobItem_controller_1.JobItemController.updateJobItem);
router.delete('/items/:id', jobItem_controller_1.JobItemController.deleteJobItem);
exports.default = router;
