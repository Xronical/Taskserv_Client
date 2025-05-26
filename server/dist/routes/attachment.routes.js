"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const fileAttachment_controller_1 = require("../controllers/fileAttachment.controller");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.use(auth_1.authenticateUser);
// Attachment routes
router.get('/jobs/:jobId/attachments', fileAttachment_controller_1.FileAttachmentController.findAllByJobId);
router.post('/jobs/:jobId/attachments', fileAttachment_controller_1.FileAttachmentController.create);
router.delete('/attachments/:id', fileAttachment_controller_1.FileAttachmentController.delete);
router.post('/attachments/:id/send', fileAttachment_controller_1.FileAttachmentController.sendAttachment);
exports.default = router;
