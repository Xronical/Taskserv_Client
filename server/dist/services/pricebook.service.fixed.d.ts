import { PrismaClient } from '@prisma/client';
interface PricebookItemInput {
    name: string;
    description: string | null;
    price: number;
    cost?: number;
    type: string;
    category?: string | null;
    modelNumber?: string | null;
    brand?: string | null;
    isBookable?: boolean;
    isInventoried?: boolean;
    isTaxable?: boolean;
    isActive?: boolean;
    companyId: number;
}
interface UpdatePricebookItemInput extends Partial<PricebookItemInput> {
    id: number;
}
interface PricebookFilters {
    type?: string;
    category?: string;
    isActive?: boolean;
    isInventoried?: boolean;
    isTaxable?: boolean;
    search?: string;
}
export declare class PricebookService {
    private prismaClient;
    constructor(prismaClient?: PrismaClient);
    listItems(companyId: number, filters?: PricebookFilters, limit?: number): Promise<({
        inventory: {
            name: string;
            id: number;
            companyId: number;
            quantity: number;
            pricebookItemId: number | null;
        }[];
    } & {
        name: string;
        id: number;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        companyId: number;
        description: string | null;
        type: string;
        price: number;
        brand: string | null;
        category: string | null;
        cost: number;
        isBookable: boolean;
        isInventoried: boolean;
        isTaxable: boolean;
        modelNumber: string | null;
    })[]>;
    createItem(data: PricebookItemInput): Promise<{
        inventory: {
            name: string;
            id: number;
            companyId: number;
            quantity: number;
            pricebookItemId: number | null;
        }[];
    } & {
        name: string;
        id: number;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        companyId: number;
        description: string | null;
        type: string;
        price: number;
        brand: string | null;
        category: string | null;
        cost: number;
        isBookable: boolean;
        isInventoried: boolean;
        isTaxable: boolean;
        modelNumber: string | null;
    }>;
    updateItem(data: UpdatePricebookItemInput): Promise<{
        name: string;
        id: number;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        companyId: number;
        description: string | null;
        type: string;
        price: number;
        brand: string | null;
        category: string | null;
        cost: number;
        isBookable: boolean;
        isInventoried: boolean;
        isTaxable: boolean;
        modelNumber: string | null;
    }>;
    findById(id: number, companyId: number): Promise<{
        name: string;
        id: number;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        companyId: number;
        description: string | null;
        type: string;
        price: number;
        brand: string | null;
        category: string | null;
        cost: number;
        isBookable: boolean;
        isInventoried: boolean;
        isTaxable: boolean;
        modelNumber: string | null;
    } | null>;
    deleteItem(id: number): Promise<{
        name: string;
        id: number;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        companyId: number;
        description: string | null;
        type: string;
        price: number;
        brand: string | null;
        category: string | null;
        cost: number;
        isBookable: boolean;
        isInventoried: boolean;
        isTaxable: boolean;
        modelNumber: string | null;
    }>;
    getCategories(companyId: number): Promise<(string | null)[]>;
    getTypes(companyId: number): Promise<string[]>;
    getBrands(companyId: number): Promise<(string | null)[]>;
}
export {};
