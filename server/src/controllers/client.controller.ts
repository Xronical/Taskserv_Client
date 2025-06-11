import { Response, Request } from 'express';
import { ClientService } from '../services/client.service';
import { z } from 'zod';
import { CustomRequestHandler } from '../types/express';
import { prisma } from '../config/prisma';
import { Client, Job, Estimate, Invoice } from '@prisma/client';

// Base schema for client data validation
const clientSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address').optional(),
  phone: z.string().optional(),
  address: z.string().nullable().optional(),
  unit: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  state: z.string().nullable().optional(),
  zipCode: z.string().nullable().optional(),
  country: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
});

// Schema for tags
const tagsSchema = z.object({
  tags: z.array(
    z.object({
      name: z.string().min(1, 'Tag name is required'),
    })
  ).optional(),
});

// Combined schema for client creation
const createClientSchema = clientSchema.merge(tagsSchema);

export class ClientController {  static create: CustomRequestHandler = async (req, res) => {
    try {
      if (!req.companyId) {
        console.error('Client creation failed - No company ID in request:', { 
          userId: req.userId,
          headers: req.headers
        });
        return res.status(401).json({
          status: 'error',
          message: 'Unauthorized - Company context required'
        });
      }      console.log('Creating client with company ID:', req.companyId);
      const validatedData = createClientSchema.parse(req.body);
      
      // Convert null values to undefined to match the service's expected types
      const clientData = {
        ...validatedData,
        address: validatedData.address ?? undefined,
        unit: validatedData.unit ?? undefined,
        city: validatedData.city ?? undefined,
        state: validatedData.state ?? undefined,
        zipCode: validatedData.zipCode ?? undefined,
        country: validatedData.country ?? undefined,
        notes: validatedData.notes ?? undefined,
      };
      
      const client = await ClientService.create({
        ...clientData,
        company: {
          connect: { id: req.companyId }
        },
        tags: validatedData.tags ? {
          create: validatedData.tags
        } : undefined
      });
      
      res.status(201).json({
        status: 'success',
        data: client,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          status: 'error',
          message: 'Validation failed',
          errors: error.errors
        });
      }
      console.error('Error creating client:', error);
      res.status(500).json({
        status: 'error',
        message: error instanceof Error ? error.message : 'Failed to create client'
      });
    }
  };
  static findAll: CustomRequestHandler = async (req, res) => {
    try {
      if (!req.companyId) {
        console.error('Company ID missing from request:', req.user);
        return res.status(401).json({
          status: 'error',
          message: 'Unauthorized - Company context required'
        });
      }

      console.log('Fetching clients for company:', req.companyId);
      const clients = await ClientService.findAll(req.companyId);
      
      res.json({
        status: 'success',
        data: clients,
      });
    } catch (error) {
      console.error('Error listing clients:', error);
      res.status(500).json({
        status: 'error',
        message: error instanceof Error ? error.message : 'Failed to list clients',
        details: process.env.NODE_ENV === 'development' ? error : undefined
      });
    }
  };

  static findById: CustomRequestHandler = async (req, res) => {
    try {
      if (!req.companyId) {
        return res.status(401).json({
          status: 'error',
          message: 'Unauthorized - Company context required'
        });
      }

      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({
          status: 'error',
          message: 'Invalid client ID'
        });
      }

      const client = await ClientService.findById(id, req.companyId);
      
      if (!client) {
        return res.status(404).json({
          status: 'error',
          message: 'Client not found'
        });
      }

      res.json({
        status: 'success',
        data: client,
      });
    } catch (error) {
      console.error('Error fetching client:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to fetch client'
      });
    }
  };

  static update: CustomRequestHandler = async (req, res) => {
    try {
      if (!req.companyId) {
        return res.status(401).json({
          status: 'error',
          message: 'Unauthorized - Company context required'
        });
      }

      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({
          status: 'error',
          message: 'Invalid client ID'
        });      }

      const validatedData = createClientSchema.parse(req.body);
      
      // Convert null values to undefined to match the service's expected types
      const clientData = {
        ...validatedData,
        address: validatedData.address ?? undefined,
        unit: validatedData.unit ?? undefined,
        city: validatedData.city ?? undefined,
        state: validatedData.state ?? undefined,
        zipCode: validatedData.zipCode ?? undefined,
        country: validatedData.country ?? undefined,
        notes: validatedData.notes ?? undefined,
      };
      
      const client = await ClientService.update(id, req.companyId, {
        ...clientData,
        tags: validatedData.tags ? {
          create: validatedData.tags
        } : undefined
      });
      
      res.json({
        status: 'success',
        data: client,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          status: 'error',
          message: 'Validation failed',
          errors: error.errors
        });
      }
      console.error('Error updating client:', error);
      const message = error instanceof Error ? error.message : 'Failed to update client';
      const status = message.includes('not found') ? 404 : 500;
      res.status(status).json({
        status: 'error',
        message
      });
    }
  };
  static delete: CustomRequestHandler = async (req, res) => {
    try {
      if (!req.companyId) {
        console.error('Delete client failed - No company ID in request:', { 
          userId: req.userId,
          headers: req.headers
        });
        return res.status(401).json({
          status: 'error',
          message: 'Unauthorized - Company context required'
        });
      }

      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({
          status: 'error',
          message: 'Invalid client ID'
        });
      }

      console.log(`Attempting to delete client ID: ${id} for company ID: ${req.companyId}`);
      
      await ClientService.delete(id, req.companyId);
      
      console.log(`Successfully deleted client ID: ${id}`);
      
      res.json({
        status: 'success',
        message: 'Client deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting client:', error);
      const message = error instanceof Error ? error.message : 'Failed to delete client';
      const status = message.includes('not found') ? 404 : 500;
      res.status(status).json({
        status: 'error',
        message
      });
    }
  };

  static search: CustomRequestHandler = async (req, res) => {
    try {
      if (!req.companyId) {
        return res.status(401).json({
          status: 'error',
          message: 'Unauthorized - Company context required'
        });
      }

      const query = req.query.q as string;
      if (!query) {
        return res.status(400).json({
          status: 'error',
          message: 'Search query is required'
        });
      }

      const clients = await ClientService.search(req.companyId, query);
      
      res.json({
        status: 'success',
        data: clients
      });
    } catch (error) {
      console.error('Error searching clients:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to search clients'
      });
    }
  };

  static getDetails: CustomRequestHandler = async (req, res) => {
    try {
      if (!req.companyId) {
        return res.status(401).json({
          status: 'error',
          message: 'Unauthorized - Company context required'
        });
      }
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({
          status: 'error',
          message: 'Invalid client ID'
        });
      }
      
      type ClientWithRelations = Client & {
        tags: Array<{ id: number; name: string }>;
        jobs: Array<Job & { jobType?: { id: number; name: string } }>;
        estimates: Array<Estimate>;
        invoices: Array<Invoice>;
      };
      
      const client = await prisma.client.findUnique({
        where: { id },
        include: {
          tags: true,
          jobs: {
            where: { isDeleted: false },
            select: {
              id: true,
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
                  name: true 
                } 
              },
              createdAt: true
            },
            orderBy: { createdAt: 'desc' },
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
        },
      }) as ClientWithRelations | null;

      if (!client) {
        return res.status(404).json({
          status: 'error',
          message: 'Client not found'
        });
      }

      // Calculate client stats
      const stats = {
        pastDue: client.invoices.reduce((sum, inv) => sum + (inv.balance || 0), 0),
        due: client.invoices.reduce((sum, inv) => sum + (inv.total || 0), 0),
        totalRevenue: client.invoices.reduce((sum, inv) => sum + ((inv.total || 0) - (inv.balance || 0)), 0),
        estimates: client.estimates.length
      };

      const responseData = {
        ...client,
        stats,
        // Remove circular references
        jobs: client.jobs.map(job => ({
          ...job,
          // Don't include client reference in jobs
          client: {
            id: client.id,
            name: client.name,
            phone: client.phone,
            email: client.email,
            address: client.address
          }
        }))
      };

      res.json({ 
        status: 'success', 
        data: responseData 
      });
    } catch (error) {
      console.error('Error fetching client details:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to fetch client details',
        details: process.env.NODE_ENV === 'development' ? error : undefined
      });
    }
  };

  static getDetailsByClientNumber: CustomRequestHandler = async (req, res) => {
    try {
      if (!req.companyId) {
        return res.status(401).json({
          status: 'error',
          message: 'Unauthorized - Company context required'
        });
      }

      const clientNumber = parseInt(req.params.clientNumber);
      if (isNaN(clientNumber)) {
        return res.status(400).json({
          status: 'error',
          message: 'Invalid client number'
        });
      }

      const client = await ClientService.findByClientNumber(clientNumber, req.companyId);
      
      if (!client) {
        return res.status(404).json({
          status: 'error',
          message: 'Client not found'
        });
      }

      res.json({
        status: 'success',
        data: client,
      });
    } catch (error) {
      console.error('Error fetching client by number:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to fetch client'
      });
    }
  };
}
