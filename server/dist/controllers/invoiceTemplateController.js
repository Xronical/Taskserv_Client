"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const invoiceTemplateService_1 = __importDefault(require("../services/invoiceTemplateService"));
const bad_request_error_1 = require("../errors/bad-request-error");
const not_found_error_1 = require("../errors/not-found-error");
/**
 * Controller for invoice template endpoints
 */
class InvoiceTemplateController {
    /**
     * Get all templates for a company
     */
    async getTemplates(req, res) {
        try {
            const { companyId } = req.user;
            const templates = await invoiceTemplateService_1.default.getAllTemplates(companyId);
            return res.status(200).json({
                success: true,
                data: templates,
            });
        }
        catch (error) {
            console.error('Error in getTemplates:', error);
            return res.status(500).json({
                success: false,
                error: error.message || 'Failed to retrieve templates',
            });
        }
    }
    /**
     * Get a single template by ID
     */
    async getTemplateById(req, res) {
        try {
            const { companyId } = req.user;
            const { id } = req.params;
            const template = await invoiceTemplateService_1.default.getTemplateById(Number(id), companyId);
            return res.status(200).json({
                success: true,
                data: template,
            });
        }
        catch (error) {
            console.error('Error in getTemplateById:', error);
            if (error instanceof not_found_error_1.NotFoundError) {
                return res.status(404).json({
                    success: false,
                    error: error.message,
                });
            }
            return res.status(500).json({
                success: false,
                error: error.message || 'Failed to retrieve template',
            });
        }
    }
    /**
     * Create a new template
     */
    async createTemplate(req, res) {
        try {
            const { companyId } = req.user;
            const templateData = req.body;
            if (!templateData.name) {
                throw new bad_request_error_1.BadRequestError('Template name is required');
            }
            if (!templateData.content) {
                throw new bad_request_error_1.BadRequestError('Template content is required');
            }
            const template = await invoiceTemplateService_1.default.createTemplate(companyId, templateData);
            return res.status(201).json({
                success: true,
                data: template,
            });
        }
        catch (error) {
            console.error('Error in createTemplate:', error);
            if (error instanceof bad_request_error_1.BadRequestError) {
                return res.status(400).json({
                    success: false,
                    error: error.message,
                });
            }
            return res.status(500).json({
                success: false,
                error: error.message || 'Failed to create template',
            });
        }
    }
    /**
     * Update a template
     */
    async updateTemplate(req, res) {
        try {
            const { companyId } = req.user;
            const { id } = req.params;
            const updateData = req.body;
            const template = await invoiceTemplateService_1.default.updateTemplate(Number(id), companyId, updateData);
            return res.status(200).json({
                success: true,
                data: template,
            });
        }
        catch (error) {
            console.error('Error in updateTemplate:', error);
            if (error instanceof not_found_error_1.NotFoundError) {
                return res.status(404).json({
                    success: false,
                    error: error.message,
                });
            }
            return res.status(500).json({
                success: false,
                error: error.message || 'Failed to update template',
            });
        }
    }
    /**
     * Delete a template
     */
    async deleteTemplate(req, res) {
        try {
            const { companyId } = req.user;
            const { id } = req.params;
            await invoiceTemplateService_1.default.deleteTemplate(Number(id), companyId);
            return res.status(200).json({
                success: true,
                message: 'Template deleted successfully',
            });
        }
        catch (error) {
            console.error('Error in deleteTemplate:', error);
            if (error instanceof not_found_error_1.NotFoundError) {
                return res.status(404).json({
                    success: false,
                    error: error.message,
                });
            }
            return res.status(500).json({
                success: false,
                error: error.message || 'Failed to delete template',
            });
        }
    }
    /**
     * Set a template as the default
     */
    async setDefaultTemplate(req, res) {
        try {
            const { companyId } = req.user;
            const { id } = req.params;
            const template = await invoiceTemplateService_1.default.setDefaultTemplate(Number(id), companyId);
            return res.status(200).json({
                success: true,
                data: template,
            });
        }
        catch (error) {
            console.error('Error in setDefaultTemplate:', error);
            if (error instanceof not_found_error_1.NotFoundError) {
                return res.status(404).json({
                    success: false,
                    error: error.message,
                });
            }
            return res.status(500).json({
                success: false,
                error: error.message || 'Failed to set default template',
            });
        }
    }
    /**
     * Get the default template
     */
    async getDefaultTemplate(req, res) {
        try {
            const { companyId } = req.user;
            const template = await invoiceTemplateService_1.default.getDefaultTemplate(companyId);
            return res.status(200).json({
                success: true,
                data: template,
            });
        }
        catch (error) {
            console.error('Error in getDefaultTemplate:', error);
            return res.status(500).json({
                success: false,
                error: error.message || 'Failed to retrieve default template',
            });
        }
    }
}
exports.default = new InvoiceTemplateController();
