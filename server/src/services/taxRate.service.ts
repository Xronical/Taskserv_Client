import { prisma } from '../config/prisma';
import { TaxRate } from '@prisma/client';
import { NotFoundError } from '../errors/not-found-error';

interface TaxRateCreateInput {
  name: string;
  rate: number;
  description?: string;
  isDefault?: boolean;
  isActive?: boolean;
  isGrouped?: boolean;
  agencyInfo?: string;
  companyId: number;
}

export class TaxRateService {
  static async findAll(companyId: number) {
    return prisma.taxRate.findMany({
      where: { 
        companyId,
        isActive: true 
      },
      orderBy: { name: 'asc' }
    });
  }
  static async findById(id: number, companyId: number) {
    console.log(`TaxRateService.findById - Searching for tax rate with ID ${id} for company ${companyId}`);
    
    // First check if the tax rate exists at all, regardless of company
    const anyTaxRate = await prisma.taxRate.findUnique({
      where: { id }
    });
    
    if (anyTaxRate && anyTaxRate.companyId !== companyId) {
      console.warn(`TaxRateService.findById - Found tax rate ID ${id} but it belongs to company ${anyTaxRate.companyId}, not ${companyId}`);
    }
    
    // Then look for a tax rate with the specific company ID
    const taxRate = await prisma.taxRate.findFirst({
      where: { 
        id,
        companyId
      }
    });

    if (!taxRate) {
      console.error(`TaxRateService.findById - Tax rate with ID ${id} not found for company ${companyId}`);
      throw new NotFoundError(`Tax rate with ID ${id} not found`);
    }

    console.log(`TaxRateService.findById - Successfully found tax rate:`, taxRate);
    return taxRate;
  }

  static async create(data: TaxRateCreateInput): Promise<TaxRate> {
    // Ensure sensible defaults
    const taxRateData = {
      ...data,
      isActive: data.isActive ?? true,
      isDefault: data.isDefault ?? false,
      isGrouped: data.isGrouped ?? false
    };

    // If this is set as default, clear other defaults first
    if (taxRateData.isDefault) {
      await this.clearDefaultTaxRates(data.companyId);
    }

    return prisma.taxRate.create({
      data: taxRateData
    });
  }

  static async update(id: number, companyId: number, data: Partial<TaxRateCreateInput>): Promise<TaxRate> {
    // Check if tax rate exists
    const existingTaxRate = await prisma.taxRate.findFirst({
      where: { 
        id,
        companyId
      }
    });

    if (!existingTaxRate) {
      throw new NotFoundError(`Tax rate with ID ${id} not found`);
    }

    // If setting as default, clear other defaults first
    if (data.isDefault) {
      await this.clearDefaultTaxRates(companyId);
    }

    return prisma.taxRate.update({
      where: { id },
      data
    });
  }

  static async delete(id: number, companyId: number): Promise<void> {
    // Check if tax rate exists
    const existingTaxRate = await prisma.taxRate.findFirst({
      where: { 
        id,
        companyId
      }
    });

    if (!existingTaxRate) {
      throw new NotFoundError(`Tax rate with ID ${id} not found`);
    }

    // Check if this tax rate is currently used by any job items
    const usedByJobItems = await prisma.jobItem.findFirst({
      where: { taxRateId: id }
    });

    if (usedByJobItems) {
      // Instead of hard deleting, mark as inactive if it's being used
      await prisma.taxRate.update({
        where: { id },
        data: { isActive: false }
      });
    } else {
      // If not used, we can hard delete
      await prisma.taxRate.delete({
        where: { id }
      });
    }

    // If this was a default tax rate, we need to set another one as default
    if (existingTaxRate.isDefault) {
      const anotherTaxRate = await prisma.taxRate.findFirst({
        where: { 
          companyId,
          isActive: true,
          id: { not: id }
        }
      });

      if (anotherTaxRate) {
        await prisma.taxRate.update({
          where: { id: anotherTaxRate.id },
          data: { isDefault: true }
        });
      }
    }
  }

  static async clearDefaultTaxRates(companyId: number): Promise<void> {
    await prisma.taxRate.updateMany({
      where: { 
        companyId,
        isDefault: true
      },
      data: { isDefault: false }
    });
  }

  static async getDefaultTaxRate(companyId: number): Promise<TaxRate | null> {
    return prisma.taxRate.findFirst({
      where: { 
        companyId,
        isDefault: true,
        isActive: true
      }
    });
  }
}
