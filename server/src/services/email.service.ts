import nodemailer from 'nodemailer';
import { PrismaClient } from '@prisma/client';
import { BadRequestError } from '../errors/bad-request-error';
import { NotFoundError } from '../errors/not-found-error';
import { formatCurrency } from '../utils/formatters';
import { config } from '../config';

const prisma = new PrismaClient();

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

export class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    // Create reusable transporter object using SMTP transport
    this.transporter = nodemailer.createTransport({
      host: config.email.host,
      port: config.email.port,
      secure: config.email.secure, // true for 465, false for other ports
      auth: {
        user: config.email.user,
        pass: config.email.password,
      },
    });
  }

  /**
   * Send an email
   */
  async sendEmail(options: EmailOptions): Promise<void> {
    if (!options.to) {
      throw new BadRequestError('Email recipient is required');
    }

    const mailOptions = {
      from: options.from || config.email.defaultFrom,
      to: options.to,
      subject: options.subject,
      html: options.html,
      cc: options.cc,
      bcc: options.bcc,
      attachments: options.attachments,
    };

    try {
      await this.transporter.sendMail(mailOptions);
    } catch (error) {
      console.error('Email sending error:', error);
      throw new Error(`Failed to send email: ${(error as Error).message}`);
    }
  }

  /**
   * Send a payment receipt
   */
  async sendPaymentReceipt(paymentId: number, companyId: number): Promise<void> {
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
      throw new NotFoundError('Payment not found');
    }

    if (!payment.client.email) {
      throw new BadRequestError('Client email is required to send a receipt');
    }

    // Format payment date
    const paymentDate = new Date(payment.paymentDate).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    // Format amounts
    const formattedAmount = formatCurrency(payment.amount);
    const formattedTip = payment.tip ? formatCurrency(payment.tip) : 'N/A';
    const formattedTotal = formatCurrency(payment.amount + (payment.tip || 0));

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
          <p><strong>Total Due:</strong> ${formatCurrency(payment.invoice.total)}</p>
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
