interface EmailOptions {
    to: string;
    subject: string;
    html: string;
    from?: string;
    cc?: string[];
    bcc?: string[];
    attachments?: Array<{
        filename: string;
        path?: string;
        content?: Buffer;
        contentType?: string;
    }>;
}
export declare class EmailService {
    private transporter;
    constructor();
    /**
     * Send an email
     */
    sendEmail(options: EmailOptions): Promise<void>;
    /**
     * Send a payment receipt
     */
    sendPaymentReceipt(paymentId: number, companyId: number): Promise<void>;
}
export {};
