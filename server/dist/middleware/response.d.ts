import { Request, Response, NextFunction } from 'express';
/**
 * Middleware to standardize API responses and handle toast notifications
 */
export declare const standardizeResponse: (req: Request, res: Response, next: NextFunction) => void;
