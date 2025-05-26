import { PrismaClient, InventoryItem } from '@prisma/client';
import { prisma } from '../config/prisma';

export class InventoryService {
  constructor(private prismaClient: PrismaClient = prisma) {}

  async listItems(companyId: number): Promise<InventoryItem[]> {
    return this.prismaClient.inventoryItem.findMany({
      where: { 
        companyId,
        isActive: true
      }
    });
  }

  async updateItem(id: number, data: Partial<InventoryItem>): Promise<InventoryItem> {
    return this.prismaClient.inventoryItem.update({
      where: { id },
      data
    });
  }

  async createItem(data: Omit<InventoryItem, 'id' | 'createdAt' | 'updatedAt'>): Promise<InventoryItem> {
    return this.prismaClient.inventoryItem.create({
      data
    });
  }

  async findById(id: number, companyId: number): Promise<InventoryItem | null> {
    return this.prismaClient.inventoryItem.findFirst({
      where: {
        id,
        companyId,
        isActive: true
      }
    });
  }

  async deleteItem(id: number, companyId: number): Promise<InventoryItem> {
    return this.prismaClient.inventoryItem.update({
      where: { id },
      data: { isActive: false }
    });
  }
}
