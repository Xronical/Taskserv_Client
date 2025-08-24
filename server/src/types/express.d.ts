import { Request, Response, NextFunction } from 'express';
import { User, Company } from '@prisma/client';

declare global {
    namespace Express {
        interface Request {
            userId: number;
            companyId: number;
            user: User;
            company: Company;
        }
    }
}

export type CustomRequestHandler = (
    req: Request,
    res: Response,
    next: NextFunction
) => Promise<void | Response> | void | Response;
