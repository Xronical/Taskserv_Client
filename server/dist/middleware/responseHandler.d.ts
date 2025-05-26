import { Request, Response, NextFunction } from 'express';
export interface ExtendedResponse extends Response {
    successWithToast: (data: any, message?: string) => void;
    successWithoutToast: (data: any) => void;
    sendError: (status: number, message: string) => void;
}
export declare const responseHandler: (req: Request, res: Response, next: NextFunction) => void;
