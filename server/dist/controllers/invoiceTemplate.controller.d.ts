import { Request, Response } from 'express';
export declare class InvoiceTemplateController {
    static getAll(req: Request, res: Response): Promise<void>;
    static getById(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static create(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static update(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static delete(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static setDefault(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static getDefault(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
}
