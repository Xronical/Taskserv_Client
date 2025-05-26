import { Request, Response } from 'express';
import { RequestWithCompany } from '../types/custom';
export declare const getTaxRates: (req: RequestWithCompany, res: Response) => Promise<void>;
export declare const getTaxRate: (req: RequestWithCompany, res: Response) => Promise<void>;
export declare const createTaxRate: (req: RequestWithCompany, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const updateTaxRate: (req: RequestWithCompany, res: Response) => Promise<void>;
export declare const deleteTaxRate: (req: Request, res: Response) => Promise<void>;
