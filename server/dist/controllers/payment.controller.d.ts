import { CustomRequestHandler } from '../types/express';
export declare class PaymentController {
    private paymentService;
    constructor();
    createPayment: CustomRequestHandler;
    getPayments: CustomRequestHandler;
    getClientPayments: CustomRequestHandler;
    getJobPayments: CustomRequestHandler;
    getInvoicePayments: CustomRequestHandler;
    getPayment: CustomRequestHandler;
    updatePayment: CustomRequestHandler;
    deletePayment: CustomRequestHandler;
    sendReceipt: CustomRequestHandler;
}
