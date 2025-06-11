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
    /**
     * Generate a PDF estimate document
     */
    generateEstimatePDF(estimateId: number): Promise<string>;
    /**
     * Add the estimate header with company info and logo
     */
    private addEstimateHeader;
    /**
     * Add estimate details
     */
    private addEstimateDetails;
    /**
     * Add estimate items table
     */
    private addEstimateItems;
    /**
     * Add estimate totals section
     */
    private addEstimateTotals;
}
declare const _default: PDFService;
export default _default;
