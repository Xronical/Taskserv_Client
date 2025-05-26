import { EstimateStatus } from '@prisma/client';
export declare class EstimateStatusValidator {
    static validateTransition(currentStatus: EstimateStatus, newStatus: EstimateStatus): boolean;
    static getValidTransitions(currentStatus: EstimateStatus): EstimateStatus[];
}
