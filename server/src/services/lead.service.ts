import { prisma } from '../config/prisma';
import { Lead, Prisma, Client, Job } from '@prisma/client';

export class LeadService {
  static async create(data: Prisma.LeadCreateInput): Promise<Lead> {
    return prisma.lead.create({
      data,
      include: {
        tasks: true,
        jobs: true,
        client: true
      }
    });
  }

  static async findAll(companyId: number): Promise<Lead[]> {    
    return prisma.lead.findMany({
      where: { companyId },
      include: {
        tasks: true,
        jobs: true,
        client: true
      }
    });
  }

  static async findById(id: number, companyId: number): Promise<Lead | null> {
    return prisma.lead.findFirst({
      where: {
        id,
        companyId
      },
      include: {
        tasks: true,
        jobs: true,
        client: true
      }
    });
  }

  static async update(id: number, companyId: number, data: Prisma.LeadUpdateInput): Promise<Lead> {
    // First verify lead exists and belongs to company
    const lead = await prisma.lead.findFirst({
      where: { id, companyId }
    });
    
    if (!lead) {
      throw new Error('Lead not found');
    }
    
    return prisma.lead.update({
      where: { id },
      data,
      include: {
        tasks: true,
        jobs: true,
        client: true
      }
    });
  }

  static async delete(id: number, companyId: number): Promise<Lead> {
    // First verify lead exists and belongs to company
    const lead = await prisma.lead.findFirst({
      where: { id, companyId }
    });
    
    if (!lead) {
      throw new Error('Lead not found');
    }
    
    return prisma.lead.delete({
      where: { id }
    });
  }

  static async convertToClient(id: number, companyId: number): Promise<{ lead: Lead; client: Client }> {
    const lead = await prisma.lead.findFirst({
      where: {
        id,
        companyId
      },
      include: {
        client: true
      }
    });

    if (!lead) {
      throw new Error('Lead not found');
    }

    if (lead.clientId) {
      throw new Error('Lead is already converted to client');
    }

    const client = await prisma.client.create({
      data: {
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
        company: { connect: { id: lead.companyId } }
      }
    });

    const updatedLead = await prisma.lead.update({
      where: { id },
      data: {
        client: { connect: { id: client.id } },
        status: 'Converted'
      },
      include: {
        client: true
      }
    });

    return { lead: updatedLead, client };
  }


  static async convertToJob(id: number, companyId: number, data: {
    title: string;
    description?: string;
    assignedToId?: number;
  }): Promise<{ lead: Lead; job: Job }> {
    const lead = await prisma.lead.findFirst({
      where: {
        id,
        companyId
      },
      include: {
        client: true
      }
    });

    if (!lead) {
      throw new Error('Lead not found');
    }

    // Create client first if not exists
    let clientId = lead.clientId;
    if (!clientId) {
      const client = await prisma.client.create({
        data: {
          name: lead.name,
          email: lead.email,
          phone: lead.phone,
          company: { connect: { id: companyId } }
        }
      });
      clientId = client.id;
    }

    const job = await prisma.job.create({
      data: {
        title: data.title,
        description: data.description,
        client: { connect: { id: clientId } },
        company: { connect: { id: companyId } },
        ...(data.assignedToId ? { user: { connect: { id: data.assignedToId } } } : {}),
        status: 'Unscheduled'
      }
    });

    const updatedLead = await prisma.lead.update({
      where: { id },
      data: {
        status: 'Converted',
        jobs: { connect: { id: job.id } },
        client: { connect: { id: clientId } }
      },
      include: {
        client: true,
        jobs: true
      }
    });

    return { lead: updatedLead, job };
  }
}
