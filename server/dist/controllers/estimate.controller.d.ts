import { Request, Response } from 'express';
export declare class EstimateController {
    static create(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static findAll(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static findById(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static update(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static updateStatus(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static delete(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static convertToJob(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static getAvailablePricebookItems(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static generatePDF(req: Request, res: Response): Promise<void | Response<any, Record<string, any>>>;
    static sendEmail(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
}
