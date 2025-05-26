import { prisma } from '../config/prisma';
import { EstimateStatus, Prisma } from '@prisma/client';
import { EstimateStatusValidator } from './estimate-status.service';
import { BadRequestError } from '../errors/bad-request-error';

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
    }

    const [job, updatedEstimate] = await prisma.$transaction([
      prisma.job.create({
        data: {
          title: estimate.title,
          description: estimate.description,
          status: 'Submitted',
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
}
