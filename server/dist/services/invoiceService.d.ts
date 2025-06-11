import { Invoice } from '@prisma/client';
/**
 * Service for handling invoice-related operations
 */
export declare class InvoiceService {
    /**
     * Get all invoices for a company
     */
    getAllInvoices(companyId: number): Promise<({
        client: {
            name: string;
            id: number;
            email: string | null;
            phone: string | null;
        };
        job: {
            id: number;
            title: string;
        } | null;
        payments: {
            id: number;
            amount: number;
            status: import(".prisma/client").$Enums.PaymentStatus;
            paymentDate: Date;
            paymentMethod: import(".prisma/client").$Enums.PaymentMethod;
        }[];
        items: {
            name: string;
            id: number;
            description: string | null;
            total: number;
            subtotal: number;
            tax: number | null;
            taxRateId: number | null;
            invoiceId: number;
            price: number;
            quantity: number;
            discount: number | null;
            pricebookItemId: number | null;
            jobItemId: number | null;
        }[];
    } & {
        id: number;
        companyId: number;
        jobId: number | null;
        notes: string | null;
        clientId: number;
        status: import(".prisma/client").$Enums.InvoiceStatus;
        total: number;
        balance: number;
        method: import(".prisma/client").$Enums.PaymentMethod | null;
        issuedAt: Date;
        dueDate: Date | null;
        invoiceNumber: string | null;
        paidAt: Date | null;
        sentAt: Date | null;
        subtotal: number;
        tax: number;
        templateId: number | null;
    })[]>; /**
     * Get a single invoice by ID
     */
    getInvoiceById(id: number, companyId: number): Promise<any>;
    /**
     * Create a new invoice from job data
     */
    createInvoiceFromJob(jobId: number, companyId: number): Promise<{
        id: number;
        companyId: number;
        jobId: number | null;
        notes: string | null;
        clientId: number;
        status: import(".prisma/client").$Enums.InvoiceStatus;
        total: number;
        balance: number;
        method: import(".prisma/client").$Enums.PaymentMethod | null;
        issuedAt: Date;
        dueDate: Date | null;
        invoiceNumber: string | null;
        paidAt: Date | null;
        sentAt: Date | null;
        subtotal: number;
        tax: number;
        templateId: number | null;
    }>; /**
     * Update an invoice
     */
    updateInvoice(id: number, companyId: number, data: any): Promise<{
        id: number;
        companyId: number;
        jobId: number | null;
        notes: string | null;
        clientId: number;
        status: import(".prisma/client").$Enums.InvoiceStatus;
        total: number;
        balance: number;
        method: import(".prisma/client").$Enums.PaymentMethod | null;
        issuedAt: Date;
        dueDate: Date | null;
        invoiceNumber: string | null;
        paidAt: Date | null;
        sentAt: Date | null;
        subtotal: number;
        tax: number;
        templateId: number | null;
    }>;
    /**
     * Send invoice email
     */
    sendInvoiceEmail(id: number, companyId: number, emailData: {
        to: string;
        cc?: string;
        bcc?: string;
        subject: string;
        message: string;
        attachPdf: boolean;
        sendCopy: boolean;
    }): Promise<void>;
    /**
     * Mark invoice as sent
     */
    markAsSent(id: number, companyId: number): Promise<Invoice>;
    /**
     * Generate PDF for invoice
     */
    generatePDF(id: number, companyId: number): Promise<string>;
    /**
     * Mark invoice as viewed
     */
    markAsViewed(id: number): Promise<{
        id: number;
        companyId: number;
        jobId: number | null;
        notes: string | null;
        clientId: number;
        status: import(".prisma/client").$Enums.InvoiceStatus;
        total: number;
        balance: number;
        method: import(".prisma/client").$Enums.PaymentMethod | null;
        issuedAt: Date;
        dueDate: Date | null;
        invoiceNumber: string | null;
        paidAt: Date | null;
        sentAt: Date | null;
        subtotal: number;
        tax: number;
        templateId: number | null;
    }>;
    /**
     * Update invoice balance and status after a payment
     */
    updateInvoiceAfterPayment(invoiceId: number, paymentAmount: number): Promise<{
        id: number;
        companyId: number;
        jobId: number | null;
        notes: string | null;
        clientId: number;
        status: import(".prisma/client").$Enums.InvoiceStatus;
        total: number;
        balance: number;
        method: import(".prisma/client").$Enums.PaymentMethod | null;
        issuedAt: Date;
        dueDate: Date | null;
        invoiceNumber: string | null;
        paidAt: Date | null;
        sentAt: Date | null;
        subtotal: number;
        tax: number;
        templateId: number | null;
    }>;
    /**
     * Delete an invoice
     */
    deleteInvoice(id: number, companyId: number): Promise<{
        id: number;
        companyId: number;
        jobId: number | null;
        notes: string | null;
        clientId: number;
        status: import(".prisma/client").$Enums.InvoiceStatus;
        total: number;
        balance: number;
        method: import(".prisma/client").$Enums.PaymentMethod | null;
        issuedAt: Date;
        dueDate: Date | null;
        invoiceNumber: string | null;
        paidAt: Date | null;
        sentAt: Date | null;
        subtotal: number;
        tax: number;
        templateId: number | null;
    }>;
    /**
     * Check for overdue invoices and update their status
     */
    updateOverdueInvoices(): Promise<number>;
}
declare const _default: InvoiceService;
export default _default;
