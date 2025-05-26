import { TaxRate } from '@prisma/client';
interface TaxRateCreateInput {
    name: string;
    rate: number;
    description?: string;
    isDefault?: boolean;
    isActive?: boolean;
    isGrouped?: boolean;
    agencyInfo?: string;
    companyId: number;
}
export declare class TaxRateService {
    static findAll(companyId: number): Promise<{
        name: string;
        id: number;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        companyId: number;
        description: string | null;
        isDefault: boolean;
        rate: number;
        isGrouped: boolean;
        agencyInfo: string | null;
    }[]>;
    static findById(id: number, companyId: number): Promise<{
        name: string;
        id: number;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        companyId: number;
        description: string | null;
        isDefault: boolean;
        rate: number;
        isGrouped: boolean;
        agencyInfo: string | null;
    }>;
    static create(data: TaxRateCreateInput): Promise<TaxRate>;
    static update(id: number, companyId: number, data: Partial<TaxRateCreateInput>): Promise<TaxRate>;
    static delete(id: number, companyId: number): Promise<void>;
    static clearDefaultTaxRates(companyId: number): Promise<void>;
    static getDefaultTaxRate(companyId: number): Promise<TaxRate | null>;
}
export {};
