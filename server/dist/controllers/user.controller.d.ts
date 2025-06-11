import { Response } from 'express';
import { RequestWithCompany } from '../types/custom';
export declare class UserController {
    static listUsers(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static inviteUser(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static deactivateUser(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static getUserById(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static updateUser(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static toggleUserStatus(req: RequestWithCompany, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
}
