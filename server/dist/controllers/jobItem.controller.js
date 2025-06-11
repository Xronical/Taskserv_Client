"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.JobItemController = void 0;
const jobItem_service_1 = require("../services/jobItem.service");
const bad_request_error_1 = require("../errors/bad-request-error");
const not_found_error_1 = require("../errors/not-found-error");
class JobItemController {
    /**
     * Get all job items for a job
     * GET /api/jobs/:jobId/items
     */
    static async getJobItems(req, res) {
        try {
            const jobId = parseInt(req.params.jobId);
            if (isNaN(jobId)) {
                throw new bad_request_error_1.BadRequestError('Invalid job ID');
            }
            const jobItems = await JobItemController.jobItemService.getJobItems(jobId);
            const extendedRes = res;
            return extendedRes.successWithoutToast(jobItems);
        }
        catch (error) {
            const extendedRes = res;
            console.error('Error getting job items:', error);
            if (error instanceof not_found_error_1.NotFoundError) {
                return extendedRes.sendError(404, error.message);
            }
            return extendedRes.sendError(500, 'Error fetching job items');
        }
    }
    /**
     * Add a new job item
     * POST /api/jobs/:jobId/items
     */
    static async createJobItem(req, res) {
        try {
            const jobId = parseInt(req.params.jobId);
            if (isNaN(jobId)) {
                throw new bad_request_error_1.BadRequestError('Invalid job ID');
            }
            const data = Object.assign(Object.assign({}, req.body), { jobId });
            const jobItem = await JobItemController.jobItemService.addJobItem(data);
            const extendedRes = res;
            const suppressToast = req.headers['x-suppress-toast'] === 'true';
            if (suppressToast) {
                return extendedRes.successWithoutToast(jobItem);
            }
            else {
                return extendedRes.successWithToast(jobItem, 'Item added successfully');
            }
        }
        catch (error) {
            console.error('Error creating job item:', error);
            const extendedRes = res;
            if (error instanceof bad_request_error_1.BadRequestError) {
                return extendedRes.sendError(400, error.message);
            }
            return extendedRes.sendError(500, 'Error creating job item');
        }
    }
    /**
     * Update a job item
     * PUT /api/jobs/items/:id
     */
    static async updateJobItem(req, res) {
        try {
            const id = parseInt(req.params.id);
            if (isNaN(id)) {
                throw new bad_request_error_1.BadRequestError('Invalid job item ID');
            }
            const data = req.body;
            const jobItem = await JobItemController.jobItemService.updateJobItem(id, data);
            const extendedRes = res;
            const suppressToast = req.headers['x-suppress-toast'] === 'true';
            if (suppressToast) {
                return extendedRes.successWithoutToast(jobItem);
            }
            else {
                return extendedRes.successWithToast(jobItem, 'Item updated successfully');
            }
        }
        catch (error) {
            console.error('Error updating job item:', error);
            const extendedRes = res;
            if (error instanceof not_found_error_1.NotFoundError) {
                return extendedRes.sendError(404, error.message);
            }
            if (error instanceof bad_request_error_1.BadRequestError) {
                return extendedRes.sendError(400, error.message);
            }
            return extendedRes.sendError(500, 'Error updating job item');
        }
    }
    /**
     * Delete a job item
     * DELETE /api/jobs/items/:id
     */
    static async deleteJobItem(req, res) {
        try {
            const id = parseInt(req.params.id);
            if (isNaN(id)) {
                throw new bad_request_error_1.BadRequestError('Invalid job item ID');
            }
            const result = await JobItemController.jobItemService.deleteJobItem(id);
            const extendedRes = res;
            const suppressToast = req.headers['x-suppress-toast'] === 'true';
            if (suppressToast) {
                return extendedRes.successWithoutToast(result);
            }
            else {
                return extendedRes.successWithToast(result, 'Item deleted successfully');
            }
        }
        catch (error) {
            console.error('Error deleting job item:', error);
            const extendedRes = res;
            if (error instanceof not_found_error_1.NotFoundError) {
                return extendedRes.sendError(404, error.message);
            }
            return extendedRes.sendError(500, 'Error deleting job item');
        }
    }
    /**
     * Get all job items for a job by job number
     * GET /api/jobs/number/:jobNumber/items
     */
    static async getJobItemsByJobNumber(req, res) {
        try {
            // Access company ID from the RequestWithCompany extension
            const companyId = req.companyId;
            if (!companyId) {
                throw new bad_request_error_1.BadRequestError('Company ID is required');
            }
            const jobNumber = parseInt(req.params.jobNumber);
            if (isNaN(jobNumber)) {
                throw new bad_request_error_1.BadRequestError('Invalid job number');
            }
            // Find the job by job number to get the database ID
            const job = await Promise.resolve().then(() => __importStar(require('../services/job.service'))).then(module => module.JobService.findByJobNumber(jobNumber, companyId));
            if (!job) {
                throw new not_found_error_1.NotFoundError('Job not found');
            }
            const jobItems = await JobItemController.jobItemService.getJobItems(job.id);
            const extendedRes = res;
            return extendedRes.successWithoutToast(jobItems);
        }
        catch (error) {
            const extendedRes = res;
            console.error('Error getting job items by job number:', error);
            if (error instanceof not_found_error_1.NotFoundError) {
                return extendedRes.sendError(404, error.message);
            }
            if (error instanceof bad_request_error_1.BadRequestError) {
                return extendedRes.sendError(400, error.message);
            }
            return extendedRes.sendError(500, 'Error fetching job items');
        }
    }
    /**
     * Add a new job item using job number
     * POST /api/jobs/number/:jobNumber/items
     */
    static async createJobItemByJobNumber(req, res) {
        try {
            // Access company ID from the RequestWithCompany extension
            const companyId = req.companyId;
            if (!companyId) {
                throw new bad_request_error_1.BadRequestError('Company ID is required');
            }
            const jobNumber = parseInt(req.params.jobNumber);
            if (isNaN(jobNumber)) {
                throw new bad_request_error_1.BadRequestError('Invalid job number');
            }
            // Find the job by job number to get the database ID
            const job = await Promise.resolve().then(() => __importStar(require('../services/job.service'))).then(module => module.JobService.findByJobNumber(jobNumber, companyId));
            if (!job) {
                throw new not_found_error_1.NotFoundError('Job not found');
            }
            const data = Object.assign(Object.assign({}, req.body), { jobId: job.id });
            const jobItem = await JobItemController.jobItemService.addJobItem(data);
            const extendedRes = res;
            const suppressToast = req.headers['x-suppress-toast'] === 'true';
            if (suppressToast) {
                return extendedRes.successWithoutToast(jobItem);
            }
            else {
                return extendedRes.successWithToast(jobItem, 'Item added successfully');
            }
        }
        catch (error) {
            console.error('Error creating job item by job number:', error);
            const extendedRes = res;
            if (error instanceof not_found_error_1.NotFoundError) {
                return extendedRes.sendError(404, error.message);
            }
            if (error instanceof bad_request_error_1.BadRequestError) {
                return extendedRes.sendError(400, error.message);
            }
            return extendedRes.sendError(500, 'Error creating job item');
        }
    }
}
exports.JobItemController = JobItemController;
JobItemController.jobItemService = new jobItem_service_1.JobItemService();
