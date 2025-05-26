import { Request, Response } from 'express';
import { Role } from '@prisma/client';
interface AuthenticatedUser {
    name: string;
    id: number;
    email: string;
    password: string;
    role: Role;
    isActive: boolean;
    companyId: number;
    createdAt: Date;
    updatedAt: Date;
}
interface AuthenticatedRequest extends Omit<Request, 'user'> {
    user: AuthenticatedUser;
}
export declare class PricebookController {
    listItems(req: AuthenticatedRequest, res: Response): Promise<void>;
    createItem(req: AuthenticatedRequest, res: Response): Promise<void>;
    getItem(req: AuthenticatedRequest, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    updateItem(req: AuthenticatedRequest, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    deleteItem(req: AuthenticatedRequest, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    getCategories(req: AuthenticatedRequest, res: Response): Promise<void>;
    getTypes(req: AuthenticatedRequest, res: Response): Promise<void>;
    getBrands(req: AuthenticatedRequest, res: Response): Promise<void>;
}
export {};
