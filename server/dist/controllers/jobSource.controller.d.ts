import { RequestWithCompany } from '../types/custom';
import { Response, NextFunction } from 'express';
export declare class JobSourceController {
    static getAll(req: RequestWithCompany, res: Response, next: NextFunction): Promise<void>;
    static create(req: RequestWithCompany, res: Response, next: NextFunction): Promise<void>;
    static update(req: RequestWithCompany, res: Response, next: NextFunction): Promise<void>;
    static delete(req: RequestWithCompany, res: Response, next: NextFunction): Promise<void>;
}
