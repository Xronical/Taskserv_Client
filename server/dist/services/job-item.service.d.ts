import { JobItem } from '@prisma/client';
interface CreateJobItemDTO {
    name: string;
    description?: string;
    quantity: number;
    price: number;
    cost: number;
    isTaxable: boolean;
    isService: boolean;
    discount?: number;
    taxRateId?: number | null;
    pricebookItemId?: number | null;
    jobId: number;
}
interface UpdateJobItemDTO {
    name?: string;
    description?: string;
    quantity?: number;
    price?: number;
    cost?: number;
    isTaxable?: boolean;
    isService?: boolean;
    discount?: number;
    taxRateId?: number | null;
    pricebookItemId?: number | null;
}
export declare class JobItemService {
    /**
     * Calculate total and tax for a job item
     */
    private calculateItemTotal;
    /**
     * Create a new job item
     */
    createJobItem(data: CreateJobItemDTO): Promise<JobItem>;
    /**
     * Update a job item
     */
    updateJobItem(id: number, data: UpdateJobItemDTO): Promise<JobItem>;
    /**
     * Update job totals
     */
    private updateJobTotals;
}
export {};
