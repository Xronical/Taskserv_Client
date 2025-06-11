interface CreateCompanyInput {
    name: string;
}
interface NumberingSettingsInput {
    useCodedJobIdentifiers: boolean;
    startingJobNumber: number;
}
export declare class CompanyService {
    static create(input: CreateCompanyInput): Promise<{
        name: string;
        id: number;
        domain: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        address: string | null;
        city: string | null;
        country: string | null;
        email: string | null;
        logoUrl: string | null;
        phone: string | null;
        state: string | null;
        website: string | null;
        zipCode: string | null;
        useCodedJobIdentifiers: boolean;
        startingJobNumber: number;
    }>;
    static findById(id: number): Promise<{
        name: string;
        id: number;
        domain: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        address: string | null;
        city: string | null;
        country: string | null;
        email: string | null;
        logoUrl: string | null;
        phone: string | null;
        state: string | null;
        website: string | null;
        zipCode: string | null;
        useCodedJobIdentifiers: boolean;
        startingJobNumber: number;
    } | null>;
    static updateNumberingSettings(companyId: number, settings: NumberingSettingsInput): Promise<{
        name: string;
        id: number;
        domain: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        address: string | null;
        city: string | null;
        country: string | null;
        email: string | null;
        logoUrl: string | null;
        phone: string | null;
        state: string | null;
        website: string | null;
        zipCode: string | null;
        useCodedJobIdentifiers: boolean;
        startingJobNumber: number;
    }>;
}
export {};
