import { Role } from '@prisma/client';
export declare class UserService {
    static findAll(companyId: number): Promise<{
        name: string;
        id: number;
        isActive: boolean;
        email: string;
        createdAt: Date;
        updatedAt: Date;
        companyId: number;
        role: import(".prisma/client").$Enums.Role;
    }[]>;
    static inviteUser(data: {
        email: string;
        name: string;
        role: Role;
        companyId: number;
    }): Promise<{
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
        tempPassword: string;
    }>;
    static findById(id: number, companyId: number): Promise<{
        name: string;
        id: number;
        isActive: boolean;
        email: string;
        createdAt: Date;
        updatedAt: Date;
        companyId: number;
        role: import(".prisma/client").$Enums.Role;
    } | null>;
    static deactivateUser(id: number, companyId: number): Promise<{
        name: string;
        id: number;
        isActive: boolean;
        email: string;
        createdAt: Date;
        updatedAt: Date;
        companyId: number;
        role: import(".prisma/client").$Enums.Role;
    }>;
}
