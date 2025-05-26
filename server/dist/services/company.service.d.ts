interface CreateCompanyInput {
    name: string;
}
export declare class CompanyService {
    static create(input: CreateCompanyInput): Promise<{
        name: string;
        id: number;
        domain: string | null;
        isActive: boolean;
        logoUrl: string | null;
        address: string | null;
        city: string | null;
        state: string | null;
        zipCode: string | null;
        country: string | null;
        phone: string | null;
        email: string | null;
        website: string | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
}
export {};
