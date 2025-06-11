import { Request, Response } from 'express';
import { CompanyService } from '../services/company.service';
import { z } from 'zod';
import { RequestWithCompany } from '../types/request';

const createCompanySchema = z.object({
  name: z.string().min(2),
});

const numberingSettingsSchema = z.object({
  useCodedJobIdentifiers: z.boolean(),
  startingJobNumber: z.number().min(1).max(999999),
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
      const message = error instanceof Error ? error.message : 'An error occurred';      res.status(400).json({ message });
    }
  }
  static async getNumberingSettings(req: RequestWithCompany, res: Response) {
    try {
      console.log('🔍 GET numbering settings called, companyId:', req.companyId);
      
      if (!req.companyId) {
        console.log('❌ No companyId in request');
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const company = await CompanyService.findById(req.companyId);
      if (!company) {
        console.log('❌ Company not found for ID:', req.companyId);
        return res.status(404).json({ message: 'Company not found' });
      }

      console.log('✅ Found company:', company.name, 'useCodedJobIdentifiers:', company.useCodedJobIdentifiers, 'startingJobNumber:', company.startingJobNumber);

      res.json({
        useCodedJobIdentifiers: company.useCodedJobIdentifiers,
        startingJobNumber: company.startingJobNumber
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(500).json({ message });
    }
  }
  static async updateNumberingSettings(req: RequestWithCompany, res: Response) {
    try {
      console.log('🔧 PUT numbering settings called, companyId:', req.companyId);
      console.log('📝 Request body:', req.body);
      
      if (!req.companyId) {
        console.log('❌ No companyId in request');
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const validatedData = numberingSettingsSchema.parse(req.body);
      console.log('✅ Validated data:', validatedData);
      
      const updatedCompany = await CompanyService.updateNumberingSettings(
        req.companyId,
        validatedData
      );

      console.log('✅ Updated company settings successfully');

      res.json({
        useCodedJobIdentifiers: updatedCompany.useCodedJobIdentifiers,
        startingJobNumber: updatedCompany.startingJobNumber
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ errors: error.errors });
      }
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(500).json({ message });
    }
  }
}
