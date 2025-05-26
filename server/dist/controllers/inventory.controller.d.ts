import { Request, Response } from 'express';
export declare class InventoryController {
    listItems(req: Request, res: Response): Promise<void>;
    updateItem(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    createItem(req: Request, res: Response): Promise<void>;
}
