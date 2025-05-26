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
            phone: string | null;
            email: string | null;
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
            quantity: number;
            pricebookItemId: number | null;
            subtotal: number;
            tax: number | null;
            taxRateId: number | null;
            invoiceId: number;
            price: number;
            discount: number | null;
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
        invoiceNumber: string | null;
        subtotal: number;
        tax: number;
        balance: number;
        method: import(".prisma/client").$Enums.PaymentMethod | null;
        issuedAt: Date;
        dueDate: Date | null;
        sentAt: Date | null;
        paidAt: Date | null;
        templateId: number | null;
    })[]>;
    /**
     * Get a single invoice by ID
     */
    getInvoiceById(id: number, companyId: number): Promise<{
        client: {
            name: string;
            id: number;
            address: string | null;
            city: string | null;
            state: string | null;
            zipCode: string | null;
            country: string | null;
            phone: string | null;
            email: string | null;
            createdAt: Date;
            updatedAt: Date;
            companyId: number;
            notes: string | null;
            isDeleted: boolean;
            unit: string | null;
        };
        job: ({
            jobType: {
                name: string;
                id: number;
                isActive: boolean;
                companyId: number;
                duration: number;
                displayOrder: number;
            } | null;
            user: {
                name: string;
                id: number;
                email: string;
            } | null;
        } & {
            id: number;
            createdAt: Date;
            updatedAt: Date;
            userId: number | null;
            companyId: number;
            title: string;
            endTime: Date | null;
            isDeleted: boolean;
            clientId: number;
            description: string | null;
            status: import(".prisma/client").$Enums.JobStatus;
            total: number | null;
            subtotal: number | null;
            tax: number | null;
            balance: number | null;
            scheduledAt: Date | null;
            jobTypeId: number | null;
            estimateId: number | null;
            leadId: number | null;
            jobAddress: string | null;
            jobCity: string | null;
            jobContactEmail: string | null;
            jobContactName: string | null;
            jobContactPhone: string | null;
            jobCountry: string | null;
            jobState: string | null;
            jobUnit: string | null;
            jobZipCode: string | null;
            source: string | null;
            tags: string[];
            taxRateId: number | null;
        }) | null;
        payments: ({
            collectedBy: {
                name: string;
                id: number;
            } | null;
        } & {
            id: number;
            createdAt: Date;
            updatedAt: Date;
            companyId: number;
            jobId: number | null;
            isDeleted: boolean;
            amount: number;
            clientId: number;
            description: string | null;
            status: import(".prisma/client").$Enums.PaymentStatus;
            paymentDate: Date;
            paymentMethod: import(".prisma/client").$Enums.PaymentMethod;
            transactionId: string | null;
            invoiceId: number | null;
            collectedById: number | null;
            tip: number | null;
            emailReceipt: boolean;
            receiptSent: boolean;
        })[];
        items: ({
            pricebookItem: {
                name: string;
                id: number;
                isActive: boolean;
                createdAt: Date;
                updatedAt: Date;
                companyId: number;
                description: string | null;
                type: string;
                price: number;
                brand: string | null;
                category: string | null;
                cost: number;
                isBookable: boolean;
                isInventoried: boolean;
                isTaxable: boolean;
                modelNumber: string | null;
            } | null;
            taxRate: {
                name: string;
                id: number;
                isActive: boolean;
                createdAt: Date;
                updatedAt: Date;
                companyId: number;
                description: string | null;
                isDefault: boolean;
                rate: number;
                isGrouped: boolean;
                agencyInfo: string | null;
            } | null;
        } & {
            name: string;
            id: number;
            description: string | null;
            total: number;
            quantity: number;
            pricebookItemId: number | null;
            subtotal: number;
            tax: number | null;
            taxRateId: number | null;
            invoiceId: number;
            price: number;
            discount: number | null;
            jobItemId: number | null;
        })[];
        template: {
            name: string;
            id: number;
            createdAt: Date;
            updatedAt: Date;
            companyId: number;
            termsAndConditions: string | null;
            isDefault: boolean;
            content: import(".prisma/client/runtime/library").JsonValue;
            headerConfig: import(".prisma/client/runtime/library").JsonValue | null;
            footerConfig: import(".prisma/client/runtime/library").JsonValue | null;
        } | null;
    } & {
        id: number;
        companyId: number;
        jobId: number | null;
        notes: string | null;
        clientId: number;
        status: import(".prisma/client").$Enums.InvoiceStatus;
        total: number;
        invoiceNumber: string | null;
        subtotal: number;
        tax: number;
        balance: number;
        method: import(".prisma/client").$Enums.PaymentMethod | null;
        issuedAt: Date;
        dueDate: Date | null;
        sentAt: Date | null;
        paidAt: Date | null;
        templateId: number | null;
    }>;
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
        invoiceNumber: string | null;
        subtotal: number;
        tax: number;
        balance: number;
        method: import(".prisma/client").$Enums.PaymentMethod | null;
        issuedAt: Date;
        dueDate: Date | null;
        sentAt: Date | null;
        paidAt: Date | null;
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
        invoiceNumber: string | null;
        subtotal: number;
        tax: number;
        balance: number;
        method: import(".prisma/client").$Enums.PaymentMethod | null;
        issuedAt: Date;
        dueDate: Date | null;
        sentAt: Date | null;
        paidAt: Date | null;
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
        invoiceNumber: string | null;
        subtotal: number;
        tax: number;
        balance: number;
        method: import(".prisma/client").$Enums.PaymentMethod | null;
        issuedAt: Date;
        dueDate: Date | null;
        sentAt: Date | null;
        paidAt: Date | null;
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
        invoiceNumber: string | null;
        subtotal: number;
        tax: number;
        balance: number;
        method: import(".prisma/client").$Enums.PaymentMethod | null;
        issuedAt: Date;
        dueDate: Date | null;
        sentAt: Date | null;
        paidAt: Date | null;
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
        invoiceNumber: string | null;
        subtotal: number;
        tax: number;
        balance: number;
        method: import(".prisma/client").$Enums.PaymentMethod | null;
        issuedAt: Date;
        dueDate: Date | null;
        sentAt: Date | null;
        paidAt: Date | null;
        templateId: number | null;
    }>;
    /**
     * Check for overdue invoices and update their status
     */
    updateOverdueInvoices(): Promise<number>;
}
declare const _default: InvoiceService;
export default _default;
