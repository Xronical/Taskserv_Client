import { Request, Response } from 'express';
export declare class CompanyController {
    static create(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
}
