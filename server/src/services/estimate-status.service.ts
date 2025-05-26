import { EstimateStatus } from '@prisma/client';

const statusTransitions: Record<EstimateStatus, EstimateStatus[]> = {
  [EstimateStatus.Unsent]: [
    EstimateStatus.Pending,
    EstimateStatus.Declined,
    EstimateStatus.Archived
  ],
  [EstimateStatus.Pending]: [
    EstimateStatus.Approved,
    EstimateStatus.Declined,
    EstimateStatus.Archived
  ],
  [EstimateStatus.Approved]: [
    EstimateStatus.Won,
    EstimateStatus.Declined,
    EstimateStatus.Archived
  ],
  [EstimateStatus.Won]: [
    EstimateStatus.Archived
  ],
  [EstimateStatus.Declined]: [
    EstimateStatus.Archived
  ],
  [EstimateStatus.Archived]: [
    EstimateStatus.Unsent
  ]
};

export class EstimateStatusValidator {
  static validateTransition(currentStatus: EstimateStatus, newStatus: EstimateStatus): boolean {
    const allowedTransitions = statusTransitions[currentStatus];
    return allowedTransitions.includes(newStatus);
  }

  static getValidTransitions(currentStatus: EstimateStatus): EstimateStatus[] {
    return statusTransitions[currentStatus];
  }
}
