import { Response } from 'express';
import { RequestWithCompany } from '../types/custom';
export declare class FileAttachmentController {
    static create(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static createByJobNumber(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static findAllByJobId(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static findAllByJobNumber(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static delete(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static sendAttachment(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
}
