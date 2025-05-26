import { Request, Response, NextFunction, RequestHandler } from 'express';
import { CustomRequestHandler } from '../types/express';
export declare const authenticateUser: RequestHandler;
/**
 * Middleware to ensure user belongs to the requested company
 */
export declare const authorizeCompanyAccess: CustomRequestHandler;
/**
 * Middleware to verify admin role
 */
export declare const requireAdmin: (req: Request, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
