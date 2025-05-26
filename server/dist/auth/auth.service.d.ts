interface RegisterDto {
    email: string;
    password: string;
    name: string;
    companyName: string;
}
interface LoginDto {
    email: string;
    password: string;
}
export declare class AuthService {
    private static prismaClient;
    static register(data: RegisterDto): Promise<{
        user: {
            name: string;
            id: number;
            isActive: boolean;
            email: string;
            createdAt: Date;
            updatedAt: Date;
            companyId: number;
            role: import(".prisma/client").$Enums.Role;
        };
        token: string;
    }>;
    static login(data: LoginDto): Promise<{
        user: {
            company: {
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
            };
            name: string;
            id: number;
            isActive: boolean;
            email: string;
            createdAt: Date;
            updatedAt: Date;
            companyId: number;
            role: import(".prisma/client").$Enums.Role;
        };
        token: string;
    }>;
}
export {};
