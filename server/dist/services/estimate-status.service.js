"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EstimateStatusValidator = void 0;
const client_1 = require("@prisma/client");
const statusTransitions = {
    [client_1.EstimateStatus.Unsent]: [
        client_1.EstimateStatus.Pending,
        client_1.EstimateStatus.Declined,
        client_1.EstimateStatus.Archived
    ],
    [client_1.EstimateStatus.Pending]: [
        client_1.EstimateStatus.Approved,
        client_1.EstimateStatus.Declined,
        client_1.EstimateStatus.Archived
    ],
    [client_1.EstimateStatus.Approved]: [
        client_1.EstimateStatus.Won,
        client_1.EstimateStatus.Declined,
        client_1.EstimateStatus.Archived
    ],
    [client_1.EstimateStatus.Won]: [
        client_1.EstimateStatus.Archived
    ],
    [client_1.EstimateStatus.Declined]: [
        client_1.EstimateStatus.Archived
    ],
    [client_1.EstimateStatus.Archived]: [
        client_1.EstimateStatus.Unsent
    ]
};
class EstimateStatusValidator {
    static validateTransition(currentStatus, newStatus) {
        const allowedTransitions = statusTransitions[currentStatus];
        return allowedTransitions.includes(newStatus);
    }
    static getValidTransitions(currentStatus) {
        return statusTransitions[currentStatus];
    }
}
exports.EstimateStatusValidator = EstimateStatusValidator;
