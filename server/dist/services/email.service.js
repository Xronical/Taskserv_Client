"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmailService = void 0;
const nodemailer_1 = __importDefault(require("nodemailer"));
const client_1 = require("@prisma/client");
const bad_request_error_1 = require("../errors/bad-request-error");
const not_found_error_1 = require("../errors/not-found-error");
const formatters_1 = require("../utils/formatters");
const config_1 = require("../config");
const prisma = new client_1.PrismaClient();
class EmailService {
    constructor() {
        // Create reusable transporter object using SMTP transport
        this.transporter = nodemailer_1.default.createTransport({
            host: config_1.config.email.host,
            port: config_1.config.email.port,
            secure: config_1.config.email.secure, // true for 465, false for other ports
            auth: {
                user: config_1.config.email.user,
                pass: config_1.config.email.password,
            },
        });
    }
    /**
     * Send an email
     */
    async sendEmail(options) {
        if (!options.to) {
            throw new bad_request_error_1.BadRequestError('Email recipient is required');
        }
        const mailOptions = {
            from: options.from || config_1.config.email.defaultFrom,
            to: options.to,
            subject: options.subject,
            html: options.html,
            cc: options.cc,
            bcc: options.bcc,
            attachments: options.attachments,
        };
        try {
            await this.transporter.sendMail(mailOptions);
        }
        catch (error) {
            console.error('Email sending error:', error);
            throw new Error(`Failed to send email: ${error.message}`);
        }
    }
    /**
     * Send a payment receipt
     */
    async sendPaymentReceipt(paymentId, companyId) {
        // Get payment with all related information
        const payment = await prisma.payment.findFirst({
            where: {
                id: paymentId,
                companyId,
                isDeleted: false,
            },
            include: {
                client: true,
                company: true,
                job: true,
                invoice: true,
                collectedBy: true,
            },
        });
        if (!payment) {
            throw new not_found_error_1.NotFoundError('Payment not found');
        }
        if (!payment.client.email) {
            throw new bad_request_error_1.BadRequestError('Client email is required to send a receipt');
        }
        // Format payment date
        const paymentDate = new Date(payment.paymentDate).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
        // Format amounts
        const formattedAmount = (0, formatters_1.formatCurrency)(payment.amount);
        const formattedTip = payment.tip ? (0, formatters_1.formatCurrency)(payment.tip) : 'N/A';
        const formattedTotal = (0, formatters_1.formatCurrency)(payment.amount + (payment.tip || 0));
        // Create receipt HTML
        const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h1 style="color: #333; margin-bottom: 5px;">Payment Receipt</h1>
          <p style="color: #666; margin-top: 0;">${payment.company.name}</p>
        </div>
        
        <div style="margin-bottom: 30px;">
          <p><strong>Receipt #:</strong> ${payment.id}</p>
          <p><strong>Date:</strong> ${paymentDate}</p>
          <p><strong>Payment Method:</strong> ${payment.paymentMethod}</p>
          ${payment.transactionId ? `<p><strong>Transaction ID:</strong> ${payment.transactionId}</p>` : ''}
        </div>
        
        <div style="margin-bottom: 30px;">
          <h2 style="color: #333; font-size: 18px; margin-bottom: 10px;">Client Information</h2>
          <p><strong>Name:</strong> ${payment.client.name}</p>
          <p><strong>Email:</strong> ${payment.client.email}</p>
          ${payment.client.phone ? `<p><strong>Phone:</strong> ${payment.client.phone}</p>` : ''}
        </div>
        
        ${payment.job ? `
        <div style="margin-bottom: 30px;">
          <h2 style="color: #333; font-size: 18px; margin-bottom: 10px;">Job Information</h2>
          <p><strong>Job #:</strong> ${payment.job.id}</p>
          <p><strong>Title:</strong> ${payment.job.title}</p>
        </div>
        ` : ''}
        
        ${payment.invoice ? `
        <div style="margin-bottom: 30px;">
          <h2 style="color: #333; font-size: 18px; margin-bottom: 10px;">Invoice Information</h2>
          <p><strong>Invoice #:</strong> ${payment.invoice.id}</p>
          <p><strong>Total Due:</strong> ${(0, formatters_1.formatCurrency)(payment.invoice.total)}</p>
        </div>
        ` : ''}
        
        <div style="margin-bottom: 30px;">
          <h2 style="color: #333; font-size: 18px; margin-bottom: 10px;">Payment Summary</h2>
          <table style="width: 100%; border-collapse: collapse;">
            <tr style="border-bottom: 1px solid #eee;">
              <td style="padding: 10px 0;"><strong>Payment Amount</strong></td>
              <td style="padding: 10px 0; text-align: right;">${formattedAmount}</td>
            </tr>
            ${payment.tip ? `
            <tr style="border-bottom: 1px solid #eee;">
              <td style="padding: 10px 0;"><strong>Tip</strong></td>
              <td style="padding: 10px 0; text-align: right;">${formattedTip}</td>
            </tr>
            ` : ''}
            <tr style="font-weight: bold;">
              <td style="padding: 10px 0;"><strong>Total</strong></td>
              <td style="padding: 10px 0; text-align: right;">${formattedTotal}</td>
            </tr>
          </table>
        </div>
        
        ${payment.description ? `
        <div style="margin-bottom: 30px;">
          <h2 style="color: #333; font-size: 18px; margin-bottom: 10px;">Notes</h2>
          <p>${payment.description}</p>
        </div>
        ` : ''}
        
        <div style="border-top: 1px solid #eee; padding-top: 20px; margin-top: 30px; text-align: center; color: #666; font-size: 12px;">
          <p>Thank you for your business!</p>
          <p>${payment.company.name} | ${payment.company.email || ''} | ${payment.company.phone || ''}</p>
        </div>
      </div>
    `;
        // Send receipt email
        await this.sendEmail({
            to: payment.client.email,
            subject: `Payment Receipt #${payment.id} from ${payment.company.name}`,
            html,
        });
    }
}
exports.EmailService = EmailService;
