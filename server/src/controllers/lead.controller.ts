import { Request, Response } from 'express';
import { z } from 'zod';
import { LeadService } from '../services/lead.service';
import { RequestWithCompany } from '../types/custom';

const leadSchema = z.object({
  name: z.string().min(2),
  email: z.string().email().optional(),
  phone: z.string().optional(),  status: z.enum(['New', 'Contacted', 'Qualified', 'Proposal', 'Negotiation', 'Converted', 'Lost']).optional(),
  source: z.enum(['Website', 'Referral', 'Advertisement', 'Social', 'Email', 'Phone', 'Other']).optional(),
  clientId: z.number().optional()
});

export class LeadController {
  static async create(req: RequestWithCompany, res: Response) {
    try {
      const validatedData = leadSchema.safeParse(req.body);
      if (!validatedData.success) {
        return res.status(400).json({ errors: validatedData.error.errors });
      }      const lead = await LeadService.create({
        ...validatedData.data,
        status: 'New',
        company: { connect: { id: req.companyId } }
      });
      
      res.status(201).json(lead);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ errors: error.errors });
      }
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(400).json({ message });
    }
  }
  static async findAll(req: RequestWithCompany, res: Response) {
    try {
      const leads = await LeadService.findAll(req.companyId);
      res.json(leads);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(500).json({ message });
    }
  }

  static async findById(req: RequestWithCompany, res: Response) {
    try {      const lead = await LeadService.findById(
        parseInt(req.params.id),
        req.companyId
      );
      
      if (!lead) {
        return res.status(404).json({ message: 'Lead not found' });
      }
      
      res.json(lead);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(500).json({ message });
    }
  }

  static async update(req: RequestWithCompany, res: Response) {
    try {
      const validatedData = leadSchema.partial().parse(req.body);      const lead = await LeadService.update(
        parseInt(req.params.id),
        req.companyId,
        {
          ...validatedData,
          ...(validatedData.clientId ? { client: { connect: { id: validatedData.clientId } } } : {})
        }
      );
      
      res.json(lead);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ errors: error.errors });
      }
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(400).json({ message });
    }
  }

  static async delete(req: RequestWithCompany, res: Response) {
    try {      await LeadService.delete(
        parseInt(req.params.id),
        req.companyId
      );
      
      res.status(204).send();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(500).json({ message });
    }
  }

  static async convertToClient(req: RequestWithCompany, res: Response) {
    try {      const result = await LeadService.convertToClient(
        parseInt(req.params.id),
        req.companyId
      );
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(400).json({ message });
    }
  }

  static async convertToJob(req: RequestWithCompany, res: Response) {
    try {
      const convertSchema = z.object({
        title: z.string().min(2),
        description: z.string().optional(),
        assignedToId: z.number().optional()
      });

      const validatedData = convertSchema.safeParse(req.body);
      if (!validatedData.success) {
        return res.status(400).json({ errors: validatedData.error.errors });
      }      const result = await LeadService.convertToJob(
        parseInt(req.params.id),
        req.companyId,
        validatedData.data
      );

      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(400).json({ message });
    }
  }
}
