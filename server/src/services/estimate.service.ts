import { prisma } from '../config/prisma';
import { EstimateStatus, Prisma } from '@prisma/client';
import { EstimateStatusValidator } from './estimate-status.service';
import { BadRequestError } from '../errors/bad-request-error';
import { JobItemService } from './jobItem.service';
import { PDFService } from './pdfService';
import { EmailService } from './email.service';

// Define input types 
export type EstimateItemInput = {
  id?: number;
  name: string;
  description?: string | null;
  quantity: number;
  price: number;
  tax?: number;
  pricebookItemId?: number | null;
};

export type EstimateCreateInput = {
  title: string;
  description?: string | null;
  clientId: number;
  companyId: number;
  status?: EstimateStatus;
  termsAndConditions?: string | null;
  validUntil?: Date | null;
  items: EstimateItemInput[];
};

export type EstimateUpdateInput = Omit<EstimateCreateInput, 'companyId'>;

const defaultInclude = {
  client: true,
  company: true,
  jobs: true,
  items: {
    include: {
      pricebookItem: true
    }
  }
} as const;

export class EstimateService {
  static async create(data: EstimateCreateInput) {
    const { items, clientId, companyId, ...rest } = data;

    // Calculate total including tax
    const total = items.reduce((sum, item) => {
      const itemTotal = item.price * item.quantity;
      const taxAmount = ((item.tax || 0) * itemTotal) / 100;
      return sum + itemTotal + taxAmount;
    }, 0);    // Create estimate with nested items
    const createData: Prisma.EstimateCreateInput = {
      ...rest,
      total,
      client: { connect: { id: clientId } },
      company: { connect: { id: companyId } }
    };

    // Add items relationship
    (createData as any).items = {
      create: items.map(item => ({
        name: item.name,
        description: item.description,
        quantity: item.quantity,
        price: item.price,
        tax: item.tax || 0,
        ...(item.pricebookItemId ? {
          pricebookItem: { connect: { id: item.pricebookItemId } }
        } : {})
      }))
    };

    return await prisma.estimate.create({
      data: createData,
      include: defaultInclude
    });
  }

  static async findAll(companyId: number) {
    return prisma.estimate.findMany({
      where: { companyId },
      include: defaultInclude,
      orderBy: { id: 'desc' }
    });
  }

  static async findById(id: number, companyId: number) {
    return prisma.estimate.findFirst({
      where: { id, companyId },
      include: defaultInclude
    });
  }

  static async update(
    id: number, 
    companyId: number,
    data: Partial<EstimateUpdateInput>
  ) {
    const estimate = await this.findById(id, companyId);

    if (!estimate) {
      throw new BadRequestError('Estimate not found');
    }

    const { items, clientId, ...rest } = data;

    if (items) {
      // Calculate new total
      const total = items.reduce((sum, item) => {
        const itemTotal = item.price * item.quantity;
        const taxAmount = ((item.tax || 0) * itemTotal) / 100;
        return sum + itemTotal + taxAmount;
      }, 0);

      // Prepare update data
      const updateData: Prisma.EstimateUpdateInput = {
        ...rest,
        total,
        ...(clientId ? { client: { connect: { id: clientId } } } : {})
      };      // Add items relationship
      (updateData as any).items = {
        deleteMany: {},
        create: items.map(item => ({
          name: item.name,
          description: item.description,
          quantity: item.quantity,
          price: item.price,
          tax: item.tax || 0,
          ...(item.pricebookItemId ? {
            pricebookItem: { connect: { id: item.pricebookItemId } }
          } : {})
        }))
      };

      return prisma.estimate.update({
        where: { id },
        data: updateData,
        include: defaultInclude
      });
    }

    // If no items to update, just update the estimate
    return prisma.estimate.update({
      where: { id },
      data: {
        ...rest,
        ...(clientId ? { client: { connect: { id: clientId } } } : {})
      },
      include: defaultInclude
    });
  }

  static async updateStatus(
    id: number,
    companyId: number,
    newStatus: EstimateStatus
  ) {
    const estimate = await this.findById(id, companyId);
    
    if (!estimate) {
      throw new BadRequestError('Estimate not found');
    }

    // Validate status transition
    EstimateStatusValidator.validateTransition(estimate.status, newStatus);

    return prisma.estimate.update({
      where: { id },
      data: { status: newStatus },
      include: defaultInclude
    });
  }

  static async delete(id: number, companyId: number): Promise<void> {
    const estimate = await this.findById(id, companyId);

    if (!estimate) {
      throw new BadRequestError('Estimate not found');
    }

    // Items will be cascade deleted due to the schema relation
    await prisma.estimate.delete({ 
      where: { id }
    });
  }
  static async convertToJob(id: number, companyId: number) {
    const estimate = await this.findById(id, companyId);

    if (!estimate) {
      throw new BadRequestError('Estimate not found');
    }

    if (estimate.status !== EstimateStatus.Approved) {
      throw new BadRequestError('Only approved estimates can be converted to jobs');
    }    // Get estimate items to transfer to job
    const estimateItems = estimate.items || [];
    
    // Generate the next job number for this company
    const lastJob = await prisma.job.findFirst({
      where: { companyId: estimate.companyId },
      orderBy: { jobNumber: 'desc' },
      select: { jobNumber: true }
    });
    
    const nextJobNumber = (lastJob?.jobNumber || 0) + 1;
    
    // Begin a transaction to ensure all operations succeed or fail together
    const [job, updatedEstimate] = await prisma.$transaction([
      prisma.job.create({
        data: {
          title: estimate.title,
          description: estimate.description,
          status: 'Submitted',
          jobNumber: nextJobNumber,
          client: { connect: { id: estimate.clientId } },
          company: { connect: { id: estimate.companyId } },
          estimate: { connect: { id: estimate.id } }
        }
      }),
      prisma.estimate.update({
        where: { id },
        data: { status: EstimateStatus.Won },
        include: defaultInclude
      })
    ]);

    // Create job items from estimate items
    if (estimateItems.length > 0) {
      await Promise.all(estimateItems.map(item => {
        return prisma.jobItem.create({
          data: {
            name: item.name,
            description: item.description || undefined,
            quantity: item.quantity,
            price: item.price,
            jobId: job.id,
            pricebookItemId: item.pricebookItemId || undefined,
            isTaxable: item.tax > 0,
            total: item.price * item.quantity * (1 + (item.tax / 100)),
            netTotal: item.price * item.quantity
          }
        });
      }));
      
      // Update job totals
      const jobItemService = new (require('./jobItem.service').JobItemService)();
      await jobItemService.updateJobTotals(job.id);
    }

    return {
      estimate: updatedEstimate,
      jobId: job.id
    };
  }

  static async getAvailablePricebookItems(companyId: number) {
    return prisma.pricebookItem.findMany({
      where: { companyId },
      orderBy: { name: 'asc' }
    });
  }

  static async generatePDF(id: number, companyId: number): Promise<string> {
    // First check if estimate exists and belongs to company
    const estimate = await this.findById(id, companyId);
    
    if (!estimate) {
      throw new BadRequestError('Estimate not found');
    }

    const pdfService = new PDFService();
    return pdfService.generateEstimatePDF(id);
  }

  static async sendEmail(
    id: number, 
    companyId: number, 
    emailData: { 
      to: string; 
      cc?: string; 
      bcc?: string; 
      subject: string; 
      message: string; 
      attachPdf: boolean; 
      sendCopy: boolean; 
    }
  ): Promise<void> {
    // First check if estimate exists and belongs to company
    const estimate = await this.findById(id, companyId);

    if (!estimate) {
      throw new BadRequestError('Estimate not found');
    }

    // Create email HTML content
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h1 style="color: #333; margin-bottom: 5px;">Estimate #${estimate.id}</h1>
          <p style="color: #666; margin-top: 0;">${estimate.company.name}</p>
        </div>
        
        ${emailData.message.replace(/\n/g, '<br>')}
        
        <div style="margin: 30px 0;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr style="border-bottom: 2px solid #eee;">
              <th style="text-align: left; padding: 10px 0;">Item</th>
              <th style="text-align: right; padding: 10px 0;">Amount</th>
            </tr>
            
            ${estimate.items.map(item => `
              <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 10px 0;">${item.name}</td>
                <td style="text-align: right; padding: 10px 0;">$${(item.quantity * item.price * (1 + (item.tax / 100))).toFixed(2)}</td>
              </tr>
            `).join('')}
            
            <tr style="font-weight: bold;">
              <td style="padding: 10px 0;"><strong>Total</strong></td>
              <td style="text-align: right; padding: 10px 0;">$${estimate.total.toFixed(2)}</td>
            </tr>
          </table>
        </div>
        
        <div style="border-top: 1px solid #eee; padding-top: 20px; margin-top: 30px; text-align: center; color: #666; font-size: 12px;">
          <p>This estimate is valid until ${estimate.validUntil ? new Date(estimate.validUntil).toLocaleDateString() : 'further notice'}.</p>
          <p>Thank you for considering our services!</p>
          <p>${estimate.company.name} | ${estimate.company.email || ''} | ${estimate.company.phone || ''}</p>
        </div>
      </div>
    `;

    const emailService = new EmailService();
    let attachments: any[] = [];

    // Generate PDF if requested
    if (emailData.attachPdf) {
      const pdfPath = await this.generatePDF(id, companyId);
      attachments.push({
        filename: `estimate-${estimate.id}.pdf`,
        path: pdfPath,
        contentType: 'application/pdf'
      });
    }

    // Prepare recipients
    const to = emailData.to;
    const cc = emailData.cc ? emailData.cc.split(',').map(email => email.trim()) : undefined;
    
    // Create BCC list
    const bccList = emailData.bcc ? emailData.bcc.split(',').map(email => email.trim()) : [];
    if (emailData.sendCopy && estimate.company.email) {
      bccList.push(estimate.company.email);
    }
    const bcc = bccList.length > 0 ? bccList : undefined;

    // Send email
    await emailService.sendEmail({
      to,
      cc,
      bcc,
      subject: emailData.subject,
      html,
      attachments
    });
  }
}
