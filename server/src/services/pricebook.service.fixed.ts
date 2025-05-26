import { PrismaClient } from '@prisma/client';
import { prisma } from '../config/prisma';

interface PricebookItemInput {
  name: string;
  description: string | null;
  price: number;
  cost?: number;
  type: string;
  category?: string | null;
  modelNumber?: string | null;
  brand?: string | null;
  isBookable?: boolean;
  isInventoried?: boolean;
  isTaxable?: boolean;
  isActive?: boolean;
  companyId: number;
}

interface UpdatePricebookItemInput extends Partial<PricebookItemInput> {
  id: number;
}

interface PricebookFilters {
  type?: string;
  category?: string;
  isActive?: boolean;
  isInventoried?: boolean;
  isTaxable?: boolean;
  search?: string;
}

export class PricebookService {
  constructor(private prismaClient: PrismaClient = prisma) {}

  async listItems(companyId: number, filters?: PricebookFilters, limit: number = 100) {
    // Build where clause based on filters
    const where: any = {
      companyId,
      ...(filters?.type && { type: filters.type }),
      ...(filters?.category && { category: filters.category }),
      ...(filters?.isActive !== undefined && { isActive: filters.isActive }),
      ...(filters?.isInventoried !== undefined && { isInventoried: filters.isInventoried }),
      ...(filters?.isTaxable !== undefined && { isTaxable: filters.isTaxable })
    };

    // Add search functionality if search term is provided
    if (filters?.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
        { brand: { contains: filters.search, mode: 'insensitive' } },
        { modelNumber: { contains: filters.search, mode: 'insensitive' } }
      ];
    }
    
    return this.prismaClient.pricebookItem.findMany({
      where,
      orderBy: {
        name: 'asc'
      },
      include: {
        inventory: true
      },
      take: limit
    });
  }

  async createItem(data: PricebookItemInput) {
    return this.prismaClient.pricebookItem.create({
      data: {
        name: data.name,
        description: data.description,
        price: data.price,
        cost: data.cost || 0,
        type: data.type,
        category: data.category,
        modelNumber: data.modelNumber,
        brand: data.brand,
        isBookable: data.isBookable ?? false,
        isInventoried: data.isInventoried ?? false,
        isTaxable: data.isTaxable ?? true,
        isActive: data.isActive ?? true,
        companyId: data.companyId
      },
      include: {
        inventory: true
      }
    });
  }

  async updateItem(data: UpdatePricebookItemInput) {
    const { id, ...updateData } = data;
    
    return this.prismaClient.pricebookItem.update({
      where: { id },
      data: updateData
    });
  }

  async findById(id: number, companyId: number) {
    return this.prismaClient.pricebookItem.findFirst({
      where: {
        id,
        companyId
      }
    });
  }

  async deleteItem(id: number) {
    return this.prismaClient.pricebookItem.delete({
      where: { id }
    });
  }

  async getCategories(companyId: number) {
    const items = await this.prismaClient.pricebookItem.findMany({
      where: { 
        companyId,
        NOT: { category: null }
      },
      select: { category: true },
      distinct: ['category']
    });
    
    return items.map(item => item.category).filter(Boolean);
  }

  async getTypes(companyId: number) {
    const items = await this.prismaClient.pricebookItem.findMany({
      where: { 
        companyId
      },
      select: { type: true },
      distinct: ['type']
    });
    
    return items.map(item => item.type);
  }

  async getBrands(companyId: number) {
    const items = await this.prismaClient.pricebookItem.findMany({
      where: { 
        companyId,
        NOT: { brand: null }
      },
      select: { brand: true },
      distinct: ['brand']
    });
    
    return items.map(item => item.brand).filter(Boolean);
  }
}
