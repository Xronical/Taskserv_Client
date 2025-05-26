import { Lead, Prisma, Client, Job } from '@prisma/client';
export declare class LeadService {
    static create(data: Prisma.LeadCreateInput): Promise<Lead>;
    static findAll(companyId: number): Promise<Lead[]>;
    static findById(id: number, companyId: number): Promise<Lead | null>;
    static update(id: number, companyId: number, data: Prisma.LeadUpdateInput): Promise<Lead>;
    static delete(id: number, companyId: number): Promise<Lead>;
    static convertToClient(id: number, companyId: number): Promise<{
        lead: Lead;
        client: Client;
    }>;
    static convertToJob(id: number, companyId: number, data: {
        title: string;
        description?: string;
        assignedToId?: number;
    }): Promise<{
        lead: Lead;
        job: Job;
    }>;
}
