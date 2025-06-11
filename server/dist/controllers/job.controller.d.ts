import { Response } from 'express';
import { RequestWithCompany } from '../types/custom';
import { ExtendedResponse } from '../middleware/responseHandler';
export declare class JobController {
    static create(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static findAll(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static findById(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static findByJobNumber(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static update(req: RequestWithCompany, res: Response): Promise<void | Response<any, Record<string, any>>>;
    static updateByJobNumber(req: RequestWithCompany, res: Response): Promise<void | Response<any, Record<string, any>>>;
    static updateStatus(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static updateStatusByJobNumber(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static delete(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static deleteByJobNumber(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static getMetrics(req: RequestWithCompany, res: ExtendedResponse): Promise<void>;
    /**
     * Get all estimates associated with a job
     */
    static getJobEstimates(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>>>;
    /**
     * Get all estimates associated with a job by job number
     */
    static getJobEstimatesByJobNumber(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>>>;
}
