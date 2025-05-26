type ClientCreateInput = {
    name: string;
    email?: string;
    phone?: string;
    address?: string;
    notes?: string;
    company: {
        connect: {
            id: number;
        };
    };
    tags?: {
        create: {
            name: string;
        }[];
    };
    isDeleted?: boolean;
};
type ClientUpdateInput = {
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
    notes?: string;
    tags?: {
        create?: {
            name: string;
        }[];
    };
};
export declare class ClientService {
    static findAll(companyId: number): Promise<{
        jobs: {
            client: {
                id: number;
                name: string;
                phone: string | null;
                email: string | null;
                address: string | null;
            };
            id: number;
            createdAt: Date;
            title: string;
            description: string | null;
            status: import(".prisma/client").$Enums.JobStatus;
            scheduledAt: Date | null;
            jobType: {
                name: string;
                id: number;
            } | null;
        }[];
        name: string;
        id: number;
        address: string | null;
        city: string | null;
        state: string | null;
        zipCode: string | null;
        country: string | null;
        phone: string | null;
        email: string | null;
        createdAt: Date;
        updatedAt: Date;
        companyId: number;
        notes: string | null;
        isDeleted: boolean;
        unit: string | null;
        invoices: {
            id: number;
            status: import(".prisma/client").$Enums.InvoiceStatus;
            total: number;
            balance: number;
            issuedAt: Date;
        }[];
    }[]>;
    static findById(id: number, companyId: number): Promise<{
        jobs: {
            client: {
                id: number;
                name: string;
                phone: string | null;
                email: string | null;
                address: string | null;
            };
            id: number;
            createdAt: Date;
            title: string;
            endTime: Date | null;
            description: string | null;
            status: import(".prisma/client").$Enums.JobStatus;
            scheduledAt: Date | null;
            jobAddress: string | null;
            jobContactName: string | null;
            jobContactPhone: string | null;
            jobType: {
                name: string;
                id: number;
            } | null;
        }[];
        stats: {
            pastDue: number;
            due: number;
            totalRevenue: number;
            estimates: number;
        };
        name: string;
        id: number;
        address: string | null;
        city: string | null;
        state: string | null;
        zipCode: string | null;
        country: string | null;
        phone: string | null;
        email: string | null;
        createdAt: Date;
        updatedAt: Date;
        companyId: number;
        notes: string | null;
        isDeleted: boolean;
        unit: string | null;
        tags: {
            name: string;
            id: number;
        }[];
        estimates: {
            id: number;
            createdAt: Date;
            title: string;
            status: import(".prisma/client").$Enums.EstimateStatus;
            total: number;
        }[];
        invoices: {
            id: number;
            status: import(".prisma/client").$Enums.InvoiceStatus;
            total: number;
            balance: number;
            issuedAt: Date;
        }[];
    } | null>;
    static create(data: ClientCreateInput): Promise<{
        tags: {
            name: string;
            id: number;
            clientId: number;
        }[];
    } & {
        name: string;
        id: number;
        address: string | null;
        city: string | null;
        state: string | null;
        zipCode: string | null;
        country: string | null;
        phone: string | null;
        email: string | null;
        createdAt: Date;
        updatedAt: Date;
        companyId: number;
        notes: string | null;
        isDeleted: boolean;
        unit: string | null;
    }>;
    static update(id: number, companyId: number, data: ClientUpdateInput): Promise<{
        tags: {
            name: string;
            id: number;
            clientId: number;
        }[];
    } & {
        name: string;
        id: number;
        address: string | null;
        city: string | null;
        state: string | null;
        zipCode: string | null;
        country: string | null;
        phone: string | null;
        email: string | null;
        createdAt: Date;
        updatedAt: Date;
        companyId: number;
        notes: string | null;
        isDeleted: boolean;
        unit: string | null;
    }>;
    static delete(id: number, companyId: number): Promise<{
        name: string;
        id: number;
        address: string | null;
        city: string | null;
        state: string | null;
        zipCode: string | null;
        country: string | null;
        phone: string | null;
        email: string | null;
        createdAt: Date;
        updatedAt: Date;
        companyId: number;
        notes: string | null;
        isDeleted: boolean;
        unit: string | null;
    }>;
    static search(companyId: number, query: string): Promise<({
        tags: {
            name: string;
            id: number;
            clientId: number;
        }[];
    } & {
        name: string;
        id: number;
        address: string | null;
        city: string | null;
        state: string | null;
        zipCode: string | null;
        country: string | null;
        phone: string | null;
        email: string | null;
        createdAt: Date;
        updatedAt: Date;
        companyId: number;
        notes: string | null;
        isDeleted: boolean;
        unit: string | null;
    })[]>;
}
export {};
