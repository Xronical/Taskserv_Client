import { Request, Response } from 'express';
import { CompanyService } from '../services/company.service';
import { z } from 'zod';

const createCompanySchema = z.object({
  name: z.string().min(2),
});

export class CompanyController {
  static async create(req: Request, res: Response) {
    try {
      const validatedData = createCompanySchema.parse(req.body);
      const company = await CompanyService.create(validatedData);
      
      res.status(201).json(company);
    } catch (error) {      if (error instanceof z.ZodError) {
        return res.status(400).json({ errors: error.errors });
      }
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(400).json({ message });
    }
  }
}
