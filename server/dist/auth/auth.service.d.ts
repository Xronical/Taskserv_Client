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
            createdAt: Date;
            updatedAt: Date;
            address: string | null;
            city: string | null;
            email: string;
            phone: string | null;
            state: string | null;
            zipCode: string | null;
            companyId: number;
            notes: string | null;
            role: import(".prisma/client").$Enums.Role;
            scheduleColor: string | null;
            additionalPhoneNumbers: import(".prisma/client/runtime/library").JsonValue | null;
            assignToJobs: boolean | null;
            callMasking: boolean | null;
            isPublic: boolean | null;
            jobTypes: import(".prisma/client/runtime/library").JsonValue | null;
            laborCostPerHour: number | null;
            phoneCountryCode: string | null;
            skills: import(".prisma/client/runtime/library").JsonValue | null;
            trackLocation: boolean | null;
            twoFactorAuth: boolean | null;
            userType: string | null;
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
            };
            name: string;
            id: number;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
            address: string | null;
            city: string | null;
            email: string;
            phone: string | null;
            state: string | null;
            zipCode: string | null;
            companyId: number;
            notes: string | null;
            role: import(".prisma/client").$Enums.Role;
            scheduleColor: string | null;
            additionalPhoneNumbers: import(".prisma/client/runtime/library").JsonValue | null;
            assignToJobs: boolean | null;
            callMasking: boolean | null;
            isPublic: boolean | null;
            jobTypes: import(".prisma/client/runtime/library").JsonValue | null;
            laborCostPerHour: number | null;
            phoneCountryCode: string | null;
            skills: import(".prisma/client/runtime/library").JsonValue | null;
            trackLocation: boolean | null;
            twoFactorAuth: boolean | null;
            userType: string | null;
        };
        token: string;
    }>;
}
export {};
