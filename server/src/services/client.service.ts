import { prisma } from '../config/prisma';
import { Prisma } from '@prisma/client';

type ClientCreateInput = {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  notes?: string;
  company: {
    connect: {
      id: number;
    };
  };
  tags?: {
    create: {
      name: string;
    }[];
  };
  isDeleted?: boolean;
};

type ClientUpdateInput = {
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  notes?: string;
  tags?: {
    create?: {
      name: string;
    }[];
  };
};

export class ClientService {  static async findAll(companyId: number) {
    try {
      console.log('ClientService.findAll called with companyId:', companyId);      const clients = await prisma.client.findMany({
        where: {
          companyId,
          isDeleted: false
        },        include: {
          jobs: {
            where: {
              isDeleted: false,
            },
            select: {
              id: true,
              jobNumber: true,
              title: true, 
              description: true,
              status: true,
              scheduledAt: true,
              jobType: {
                select: {
                  id: true,
                  name: true,
                }
              },
              createdAt: true,
            },
            orderBy: {
              createdAt: 'desc',
            },
          },
          invoices: {
            select: {
              id: true,
              total: true,
              balance: true,
              status: true,
              issuedAt: true,
            }
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      // Process each client to add minimal client info to jobs
      return clients.map(client => ({
        ...client,
        jobs: client.jobs.map(job => ({
          ...job,
          client: {
            id: client.id,
            name: client.name,
            phone: client.phone,
            email: client.email,
            address: client.address
          }
        }))
      }));
    } catch (error) {
      console.error('Database error in ClientService.findAll:', error);
      throw error;
    }
  }  static async findById(id: number, companyId: number) {
    const client = await prisma.client.findFirst({
      where: {
        id,
        companyId,
        isDeleted: false
      },
      select: {
        id: true,
        clientNumber: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        unit: true,
        city: true,
        state: true,
        zipCode: true,
        country: true,
        notes: true,
        companyId: true,
        createdAt: true,
        updatedAt: true,
        isDeleted: true,
        tags: {
          select: {
            id: true,
            name: true
          }
        },
        jobs: {
          where: {
            isDeleted: false,
          },          select: {
            id: true,
            jobNumber: true,
            title: true,
            description: true,
            status: true,
            scheduledAt: true,
            endTime: true,
            jobContactName: true,
            jobContactPhone: true,
            jobAddress: true,
            jobType: {
              select: {
                id: true,
                name: true,
              },
            },
            createdAt: true
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
        estimates: {
          select: {
            id: true,
            title: true,
            status: true,
            total: true,
            createdAt: true
          }
        },
        invoices: {
          select: {
            id: true,
            total: true,
            balance: true,
            status: true,
            issuedAt: true
          }
        }
      }
    });

    if (client) {
      // Add minimal client info to jobs to prevent circular references
      const jobsWithClientInfo = client.jobs.map(job => ({
        ...job,
        client: {
          id: client.id,
          name: client.name,
          phone: client.phone,
          email: client.email,
          address: client.address
        }
      }));

      // Calculate stats
      const stats = {
        pastDue: (client.invoices || []).reduce((sum, inv) => sum + (inv.balance || 0), 0),
        due: (client.invoices || []).reduce((sum, inv) => sum + (inv.total || 0), 0),
        totalRevenue: (client.invoices || []).reduce((sum, inv) => sum + ((inv.total || 0) - (inv.balance || 0)), 0),
        estimates: (client.estimates || []).length
      };

      return {
        ...client,
        jobs: jobsWithClientInfo,
        stats
      };
    }

    return client;
  }
  static async findByClientNumber(clientNumber: number, companyId: number) {
    const client = await prisma.client.findFirst({
      where: {
        clientNumber,
        companyId,
        isDeleted: false
      },
      select: {
        id: true,
        clientNumber: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        unit: true,
        city: true,
        state: true,
        zipCode: true,
        country: true,
        notes: true,
        companyId: true,
        createdAt: true,
        updatedAt: true,
        isDeleted: true,
        tags: {
          select: {
            id: true,
            name: true
          }
        },
        jobs: {
          where: {
            isDeleted: false,
          },
          select: {
            id: true,
            jobNumber: true,
            title: true,
            description: true,
            status: true,
            scheduledAt: true,
            endTime: true,
            jobContactName: true,
            jobContactPhone: true,
            jobAddress: true,
            jobType: {
              select: {
                id: true,
                name: true,
              },
            },
            createdAt: true
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
        estimates: {
          select: {
            id: true,
            title: true,
            status: true,
            total: true,
            createdAt: true
          }
        },
        invoices: {
          select: {
            id: true,
            total: true,
            balance: true,
            status: true,
            issuedAt: true
          }
        }
      }
    });

    if (client) {
      // Add minimal client info to jobs to prevent circular references
      const jobsWithClientInfo = client.jobs.map(job => ({
        ...job,
        client: {
          id: client.id,
          name: client.name,
          phone: client.phone,
          email: client.email,
          address: client.address
        }
      }));

      // Calculate stats
      const stats = {
        pastDue: (client.invoices || []).reduce((sum, inv) => sum + (inv.balance || 0), 0),
        due: (client.invoices || []).reduce((sum, inv) => sum + (inv.total || 0), 0),
        totalRevenue: (client.invoices || []).reduce((sum, inv) => sum + ((inv.total || 0) - (inv.balance || 0)), 0),
        estimates: (client.estimates || []).length
      };

      return {
        ...client,
        jobs: jobsWithClientInfo,
        stats
      };
    }

    return client;
  }
  
  static async create(data: ClientCreateInput) {
    // Generate the next client number for this company
    const lastClient = await prisma.client.findFirst({
      where: { companyId: data.company.connect.id },
      orderBy: { clientNumber: 'desc' },
      select: { clientNumber: true }
    });
    
    const nextClientNumber = (lastClient?.clientNumber || 0) + 1;

    const clientData: Prisma.ClientCreateInput = {
      ...data,
      clientNumber: nextClientNumber,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    return prisma.client.create({
      data: {
        ...clientData,
      },
      include: {
        tags: true,
      },
    });
  }

  static async update(id: number, companyId: number, data: ClientUpdateInput) {
    // First verify the client belongs to the company
    const existingClient = await this.findById(id, companyId);
    if (!existingClient) {
      throw new Error('Client not found or belongs to another company');
    }

    // Delete existing tags if new ones are provided
    if (data.tags?.create) {
      await prisma.clientTag.deleteMany({
        where: { clientId: id },
      });
    }

    const clientData: Prisma.ClientUpdateInput = {
      ...data,
      updatedAt: new Date(),
      tags: data.tags,
    };

    return prisma.client.update({
      where: { id },
      data: clientData,
      include: {
        tags: true,
      },
    });
  }
  static async delete(id: number, companyId: number) {
    // First verify the client belongs to the company
    console.log(`Verifying client ID ${id} for company ID ${companyId}`);
    const existingClient = await this.findById(id, companyId);

    if (!existingClient) {
      console.error(`Client ID ${id} not found or doesn't belong to company ID ${companyId}`);
      throw new Error('Client not found or belongs to another company');
    }

    console.log(
      `Client found, proceeding with deletion: ${JSON.stringify({
        id: existingClient.id,
        name: existingClient.name,
        companyId: existingClient.companyId,
      })}`
    );

    try {
      // Soft delete the client and related jobs
      return await prisma.client.update({
        where: { id },
        data: {
          isDeleted: true,
          updatedAt: new Date(),
          jobs: {
            updateMany: {
              where: { isDeleted: false },
              data: { isDeleted: true },
            },
          },
        },
      });
    } catch (error) {
      console.error(`Error during client deletion:`, error);
      throw error;
    }
  }

  static async search(companyId: number, query: string) {
    return prisma.client.findMany({
      where: {
        companyId,
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { email: { contains: query, mode: 'insensitive' } },
          { phone: { contains: query, mode: 'insensitive' } },
          { address: { contains: query, mode: 'insensitive' } },
          { notes: { contains: query, mode: 'insensitive' } },
        ],
      },
      include: {
        tags: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }
}
