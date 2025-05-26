import { Response } from 'express';
import { RequestWithCompany } from '../types/custom';
export declare class LeadController {
    static create(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static findAll(req: RequestWithCompany, res: Response): Promise<void>;
    static findById(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static update(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static delete(req: RequestWithCompany, res: Response): Promise<void>;
    static convertToClient(req: RequestWithCompany, res: Response): Promise<void>;
    static convertToJob(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
}
