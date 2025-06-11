"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FileAttachmentController = void 0;
const zod_1 = require("zod");
const fileAttachment_service_1 = require("../services/fileAttachment.service");
const job_service_1 = require("../services/job.service");
const fileAttachmentSchema = zod_1.z.object({
    fileUrl: zod_1.z.string().url(),
    fileName: zod_1.z.string().optional(),
    fileType: zod_1.z.string().optional(),
    fileSize: zod_1.z.number().int().nonnegative().optional(),
    uploadedBy: zod_1.z.string().optional(),
    jobId: zod_1.z.number().int().positive()
});
class FileAttachmentController {
    static async create(req, res) {
        var _a;
        try {
            if (!req.companyId) {
                return res.status(401).json({ message: 'Unauthorized' });
            }
            const jobId = parseInt(req.params.jobId);
            if (isNaN(jobId)) {
                return res.status(400).json({ message: 'Invalid job ID' });
            }
            // Verify job exists and belongs to company
            const job = await job_service_1.JobService.findById(jobId, req.companyId);
            if (!job) {
                return res.status(404).json({ message: 'Job not found or does not belong to company' });
            }
            // If files were uploaded via multer middleware
            if (req.files && Array.isArray(req.files) && req.files.length > 0) {
                // Handle file uploads
                const uploadedFiles = req.files;
                const attachments = [];
                for (const file of uploadedFiles) {
                    const fileData = {
                        fileUrl: file.path, // The path where multer stored the file
                        fileName: file.originalname,
                        fileType: file.mimetype,
                        fileSize: file.size,
                        jobId,
                        uploadedBy: ((_a = req.user) === null || _a === void 0 ? void 0 : _a.name) || 'System'
                    };
                    const attachment = await fileAttachment_service_1.FileAttachmentService.create(fileData);
                    attachments.push(attachment);
                }
                return res.status(201).json(attachments);
            }
            // If file data was sent in JSON format
            const validatedData = fileAttachmentSchema.parse(Object.assign(Object.assign({}, req.body), { jobId }));
            const attachment = await fileAttachment_service_1.FileAttachmentService.create({
                fileUrl: validatedData.fileUrl,
                fileName: validatedData.fileName || 'Untitled',
                fileType: validatedData.fileType || 'application/octet-stream',
                fileSize: validatedData.fileSize || 0,
                jobId: validatedData.jobId,
                uploadedBy: validatedData.uploadedBy
            });
            res.status(201).json(attachment);
        }
        catch (error) {
            if (error instanceof zod_1.z.ZodError) {
                return res.status(400).json({
                    message: 'Validation error',
                    errors: error.errors
                });
            }
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(400).json({ message });
        }
    }
    static async createByJobNumber(req, res) {
        var _a;
        try {
            if (!req.companyId) {
                return res.status(401).json({ message: 'Unauthorized' });
            }
            const jobNumber = parseInt(req.params.jobNumber);
            if (isNaN(jobNumber)) {
                return res.status(400).json({ message: 'Invalid job number' });
            }
            // Find the job by job number to get the database ID
            const job = await job_service_1.JobService.findByJobNumber(jobNumber, req.companyId);
            if (!job) {
                return res.status(404).json({ message: 'Job not found or does not belong to company' });
            }
            // If files were uploaded via multer middleware
            if (req.files && Array.isArray(req.files) && req.files.length > 0) {
                // Handle file uploads
                const uploadedFiles = req.files;
                const attachments = [];
                for (const file of uploadedFiles) {
                    const fileData = {
                        fileUrl: file.path, // The path where multer stored the file
                        fileName: file.originalname,
                        fileType: file.mimetype,
                        fileSize: file.size,
                        jobId: job.id,
                        uploadedBy: ((_a = req.user) === null || _a === void 0 ? void 0 : _a.name) || 'System'
                    };
                    const attachment = await fileAttachment_service_1.FileAttachmentService.create(fileData);
                    attachments.push(attachment);
                }
                return res.status(201).json(attachments);
            }
            // If file data was sent in JSON format
            const validatedData = fileAttachmentSchema.parse(Object.assign(Object.assign({}, req.body), { jobId: job.id }));
            const attachment = await fileAttachment_service_1.FileAttachmentService.create({
                fileUrl: validatedData.fileUrl,
                fileName: validatedData.fileName || 'Untitled',
                fileType: validatedData.fileType || 'application/octet-stream',
                fileSize: validatedData.fileSize || 0,
                jobId: validatedData.jobId,
                uploadedBy: validatedData.uploadedBy
            });
            res.status(201).json(attachment);
        }
        catch (error) {
            if (error instanceof zod_1.z.ZodError) {
                return res.status(400).json({
                    message: 'Validation error',
                    errors: error.errors
                });
            }
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(400).json({ message });
        }
    }
    static async findAllByJobId(req, res) {
        try {
            if (!req.companyId) {
                return res.status(401).json({ message: 'Unauthorized' });
            }
            const jobId = parseInt(req.params.jobId);
            if (isNaN(jobId)) {
                return res.status(400).json({ message: 'Invalid job ID' });
            }
            // Verify job exists and belongs to company
            const job = await job_service_1.JobService.findById(jobId, req.companyId);
            if (!job) {
                return res.status(404).json({ message: 'Job not found or does not belong to company' });
            }
            const attachments = await fileAttachment_service_1.FileAttachmentService.findAllByJobId(jobId);
            res.json(attachments);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(500).json({ message });
        }
    }
    static async findAllByJobNumber(req, res) {
        try {
            if (!req.companyId) {
                return res.status(401).json({ message: 'Unauthorized' });
            }
            const jobNumber = parseInt(req.params.jobNumber);
            if (isNaN(jobNumber)) {
                return res.status(400).json({ message: 'Invalid job number' });
            }
            // Find the job by job number to get the database ID
            const job = await job_service_1.JobService.findByJobNumber(jobNumber, req.companyId);
            if (!job) {
                return res.status(404).json({ message: 'Job not found or does not belong to company' });
            }
            const attachments = await fileAttachment_service_1.FileAttachmentService.findAllByJobId(job.id);
            res.json(attachments);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(500).json({ message });
        }
    }
    static async delete(req, res) {
        try {
            if (!req.companyId) {
                return res.status(401).json({ message: 'Unauthorized' });
            }
            const id = parseInt(req.params.id);
            if (isNaN(id)) {
                return res.status(400).json({ message: 'Invalid attachment ID' });
            }
            // Find the attachment
            const attachment = await fileAttachment_service_1.FileAttachmentService.findById(id);
            if (!attachment) {
                return res.status(404).json({ message: 'Attachment not found' });
            }
            // Verify the job belongs to the company
            const job = await job_service_1.JobService.findById(attachment.jobId, req.companyId);
            if (!job) {
                return res.status(404).json({ message: 'Job not found or does not belong to company' });
            }
            await fileAttachment_service_1.FileAttachmentService.delete(id);
            res.status(204).send();
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(500).json({ message });
        }
    }
    static async sendAttachment(req, res) {
        try {
            if (!req.companyId) {
                return res.status(401).json({ message: 'Unauthorized' });
            }
            const id = parseInt(req.params.id);
            if (isNaN(id)) {
                return res.status(400).json({ message: 'Invalid attachment ID' });
            }
            // Find the attachment
            const attachment = await fileAttachment_service_1.FileAttachmentService.findById(id);
            if (!attachment) {
                return res.status(404).json({ message: 'Attachment not found' });
            }
            // Verify the job belongs to the company
            const job = await job_service_1.JobService.findById(attachment.jobId, req.companyId);
            if (!job) {
                return res.status(404).json({ message: 'Job not found or does not belong to company' });
            }
            // This would typically involve some email sending logic
            // For now, just return a success response
            res.json({ message: 'Attachment sent successfully' });
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(500).json({ message });
        }
    }
}
exports.FileAttachmentController = FileAttachmentController;
