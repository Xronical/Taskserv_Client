import { Request, Response } from 'express';
export declare class JobItemController {
    private static jobItemService;
    /**
     * Get all job items for a job
     * GET /api/jobs/:jobId/items
     */
    static getJobItems(req: Request, res: Response): Promise<void>;
    /**
     * Add a new job item
     * POST /api/jobs/:jobId/items
     */
    static createJobItem(req: Request, res: Response): Promise<void>;
    /**
     * Update a job item
     * PUT /api/jobs/items/:id
     */
    static updateJobItem(req: Request, res: Response): Promise<void>;
    /**
     * Delete a job item
     * DELETE /api/jobs/items/:id
     */
    static deleteJobItem(req: Request, res: Response): Promise<void>;
}
