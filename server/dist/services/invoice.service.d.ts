import { Invoice, Prisma, PaymentMethod } from '@prisma/client';
export declare class InvoiceService {
    create(data: Prisma.InvoiceCreateInput): Promise<Invoice>;
    findAll(companyId: number): Promise<Invoice[]>;
    findById(id: number, companyId: number): Promise<Invoice | null>;
    createFromJob(jobId: number, companyId: number): Promise<Invoice>;
    update(id: number, companyId: number, data: Prisma.InvoiceUpdateInput, items?: Array<{
        name: string;
        quantity: number;
        price: number;
    }>): Promise<Invoice>;
    updatePaymentMethod(id: number, companyId: number, method: PaymentMethod): Promise<Invoice>;
    delete(id: number, companyId: number): Promise<Invoice>;
    markAsSent(id: number, companyId: number): Promise<Invoice>;
    generatePDF(id: number, companyId: number): Promise<string>;
    sendInvoiceEmail(id: number, companyId: number, emailData: {
        to: string;
        cc?: string;
        bcc?: string;
        subject: string;
        message: string;
        attachPdf: boolean;
        sendCopy: boolean;
    }): Promise<void>;
}
declare const _default: InvoiceService;
export default _default;
