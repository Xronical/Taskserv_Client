import { Response } from 'express';
import { RequestWithCompany } from '../types/custom';
import { ExtendedResponse } from '../middleware/responseHandler';
export declare class JobController {
    static create(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static findAll(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static findById(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static update(req: RequestWithCompany, res: Response): Promise<void | Response<any, Record<string, any>>>;
    static updateStatus(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static delete(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static getMetrics(req: RequestWithCompany, res: ExtendedResponse): Promise<ExtendedResponse>;
}
