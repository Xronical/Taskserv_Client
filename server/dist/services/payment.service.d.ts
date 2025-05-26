import { Payment, PaymentMethod, PaymentStatus } from "@prisma/client";
interface CreatePaymentDTO {
    amount: number;
    paymentMethod: PaymentMethod;
    transactionId?: string;
    status?: PaymentStatus;
    description?: string;
    invoiceId?: number;
    jobId?: number;
    clientId: number;
    companyId: number;
    collectedById?: number;
    tip?: number;
    emailReceipt?: boolean;
    paymentItems?: {
        jobItemId: number;
        amount: number;
    }[];
}
interface UpdatePaymentDTO {
    amount?: number;
    paymentMethod?: PaymentMethod;
    transactionId?: string;
    status?: PaymentStatus;
    description?: string;
    invoiceId?: number;
    jobId?: number;
    clientId?: number;
    collectedById?: number;
    tip?: number;
    emailReceipt?: boolean;
    receiptSent?: boolean;
}
export declare class PaymentService {
    /**
     * Create a new payment
     */
    createPayment(data: CreatePaymentDTO): Promise<Payment>;
    /**
     * Get payments by company ID
     */
    getPaymentsByCompany(companyId: number): Promise<Payment[]>;
    /**
     * Get payments by client ID
     */
    getPaymentsByClient(clientId: number, companyId: number): Promise<Payment[]>; /**
     * Get payments by job ID
     */
    getPaymentsByJob(jobId: number, companyId: number): Promise<Payment[]>;
    /**
     * Get payments by invoice ID
     */
    getPaymentsByInvoice(invoiceId: number, companyId: number): Promise<Payment[]>;
    /**
     * Get a payment by ID
     */
    getPaymentById(id: number, companyId: number): Promise<Payment | null>;
    /**
     * Update a payment
     */
    updatePayment(id: number, companyId: number, data: UpdatePaymentDTO): Promise<Payment>;
    /**
     * Delete a payment (soft delete)
     */
    deletePayment(id: number, companyId: number): Promise<Payment>;
    /**
     * Send a receipt for a payment
     */
    sendReceipt(id: number, companyId: number): Promise<Payment>;
}
export {};
