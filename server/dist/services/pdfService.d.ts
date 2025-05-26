/**
 * Service to generate PDF documents
 */
export declare class PDFService {
    /**
     * Generate a PDF invoice document
     */
    generateInvoicePDF(invoiceId: number): Promise<string>;
    /**
     * Apply template styling to the PDF
     */
    private applyTemplate;
    /**
     * Add the invoice header with company info and logo
     */
    private addInvoiceHeader;
    /**
     * Add client information
     */
    private addClientInfo;
    /**
     * Add additional invoice details
     */
    private addInvoiceDetails;
    /**
     * Add line items table
     */
    private addLineItems;
    /**
     * Add totals section
     */
    private addTotals;
    /**
     * Add payment history section
     */
    private addPaymentHistory;
    /**
     * Add terms and conditions
     */
    private addTermsAndConditions;
}
declare const _default: PDFService;
export default _default;
