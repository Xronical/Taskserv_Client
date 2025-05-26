import { Prisma, NotificationType } from '@prisma/client';
export declare class NotificationService {
    static create(data: {
        message: string;
        type: NotificationType;
        recipient?: string;
        jobId?: number;
        clientId?: number;
        companyId: number;
    }): Promise<{
        id: number;
        createdAt: Date;
        companyId: number;
        jobId: number | null;
        type: string;
        message: string;
        recipient: string | null;
    }>;
    static list(params: {
        companyId: number;
        limit?: number;
        type?: NotificationType;
        recipient?: string;
        isRead?: boolean;
    }): Promise<{
        id: number;
        createdAt: Date;
        companyId: number;
        jobId: number | null;
        type: string;
        message: string;
        recipient: string | null;
    }[]>;
    static markAsRead(id: number, companyId: number): Promise<{
        id: number;
        createdAt: Date;
        companyId: number;
        jobId: number | null;
        type: string;
        message: string;
        recipient: string | null;
    }>;
    static markAllAsRead(companyId: number, recipient?: string): Promise<Prisma.BatchPayload>;
}
