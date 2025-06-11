import { Request, Response } from 'express';
import { RequestWithCompany } from '../types/request';
export declare class CompanyController {
    static create(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static getNumberingSettings(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static updateNumberingSettings(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
}
