"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const invoiceController_1 = __importDefault(require("../controllers/invoiceController"));
const invoiceTemplateController_1 = __importDefault(require("../controllers/invoiceTemplateController"));
const router = (0, express_1.Router)();
// Helper to wrap async route handlers
const asyncHandler = (fn) => {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
};
// Protect all routes with authentication
router.use(auth_1.authenticateUser);
// Invoice routes
router.get('/invoices', asyncHandler(invoiceController_1.default.getInvoices));
router.get('/invoices/:id', asyncHandler(invoiceController_1.default.getInvoiceById));
router.post('/invoices/create-from-job', asyncHandler(invoiceController_1.default.createInvoiceFromJob));
router.put('/invoices/:id', asyncHandler(invoiceController_1.default.updateInvoice));
router.patch('/invoices/:id/status', asyncHandler(invoiceController_1.default.updateStatus));
router.post('/invoices/:id/mark-sent', asyncHandler(invoiceController_1.default.markAsSent));
router.post('/invoices/:id/email', asyncHandler(invoiceController_1.default.sendInvoiceEmail));
router.delete('/invoices/:id', asyncHandler(invoiceController_1.default.deleteInvoice));
router.get('/invoices/:id/pdf', asyncHandler(invoiceController_1.default.generatePDF));
// Template routes
router.get('/invoice-templates', asyncHandler(invoiceTemplateController_1.default.getTemplates));
router.get('/invoice-templates/default', asyncHandler(invoiceTemplateController_1.default.getDefaultTemplate));
router.get('/invoice-templates/:id', asyncHandler(invoiceTemplateController_1.default.getTemplateById));
router.post('/invoice-templates', asyncHandler(invoiceTemplateController_1.default.createTemplate));
router.put('/invoice-templates/:id', asyncHandler(invoiceTemplateController_1.default.updateTemplate));
router.delete('/invoice-templates/:id', asyncHandler(invoiceTemplateController_1.default.deleteTemplate));
router.post('/invoice-templates/:id/set-default', asyncHandler(invoiceTemplateController_1.default.setDefaultTemplate));
exports.default = router;
