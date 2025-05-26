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
export declare const listItems: (req: AuthenticatedRequest, res: Response) => Promise<void>;
export declare const createItem: (req: AuthenticatedRequest, res: Response) => Promise<void>;
export declare const getItem: (req: AuthenticatedRequest, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const updateItem: (req: AuthenticatedRequest, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const deleteItem: (req: AuthenticatedRequest, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const getCategories: (req: AuthenticatedRequest, res: Response) => Promise<void>;
export declare const getTypes: (req: AuthenticatedRequest, res: Response) => Promise<void>;
export declare const getBrands: (req: AuthenticatedRequest, res: Response) => Promise<void>;
export declare const getAllMetadata: (req: AuthenticatedRequest, res: Response) => Promise<void>;
export {};
