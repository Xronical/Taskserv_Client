import type { Job } from '@prisma/client';
import { JobStatus } from '@prisma/client';
type JobCreateData = {
    title: string;
    description?: string;
    status?: JobStatus;
    scheduledAt?: Date;
    endTime?: Date;
    clientId: number;
    companyId: number;
    jobTypeId?: number;
    userId?: number;
    estimateId?: number;
    source?: string;
    tags?: string[];
    jobAddress?: string;
    jobUnit?: string;
    jobCity?: string;
    jobState?: string;
    jobZipCode?: string;
    jobCountry?: string;
    jobContactName?: string;
    jobContactPhone?: string;
    jobContactEmail?: string;
    taxRateId?: number;
    subtotal?: number;
    tax?: number;
    total?: number;
    balance?: number;
};
type JobUpdateData = Partial<JobCreateData>;
export declare class JobService {
    static create(data: JobCreateData): Promise<Job>;
    static findAll(companyId: number, filters?: {
        status?: JobStatus;
        technicianId?: number;
    }): Promise<Job[]>;
    static findById(id: number, companyId: number): Promise<Job | null>;
    static findByJobNumber(jobNumber: number, companyId: number): Promise<Job | null>;
    static createFromEstimate(estimateId: number, companyId: number): Promise<Job>;
    static update(id: number, companyId: number, data: JobUpdateData): Promise<Job>;
    static updateStatus(id: number, companyId: number, status: JobStatus): Promise<Job>;
    static delete(id: number, companyId: number): Promise<Job>;
}
export {};
