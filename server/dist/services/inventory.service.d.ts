import { PrismaClient, InventoryItem } from '@prisma/client';
export declare class InventoryService {
    private prismaClient;
    constructor(prismaClient?: PrismaClient);
    listItems(companyId: number): Promise<InventoryItem[]>;
    updateItem(id: number, data: Partial<InventoryItem>): Promise<InventoryItem>;
    createItem(data: Omit<InventoryItem, 'id' | 'createdAt' | 'updatedAt'>): Promise<InventoryItem>;
    findById(id: number, companyId: number): Promise<InventoryItem | null>;
    deleteItem(id: number, companyId: number): Promise<InventoryItem>;
}
