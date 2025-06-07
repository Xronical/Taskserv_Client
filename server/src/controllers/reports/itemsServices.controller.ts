import { Request, Response } from 'express';
import { prisma } from '../../config/prisma';
import { ExtendedResponse } from '../../middleware/responseHandler';
import { format, startOfDay, endOfDay } from 'date-fns';

interface ItemsServicesReportData {
  id: number;
  name: string;
  description: string;
  category: string;
  type: 'Service' | 'Item';
  unitsSold: number;
  salesPrice: number;
  cost: number;
  profitMargin: number;
  totalRevenue: number;
  totalCost: number;
  totalProfit: number;
  averagePrice: number;
  averageCost: number;
  jobsCount: number;
}

interface ItemsServicesReportSummary {
  totalRevenue: number;
  totalCost: number;
  totalProfit: number;
  totalProfitMargin: number;
  totalItemsSold: number;
  servicesCount: number;
  itemsCount: number;
  topPerformingItems: ItemsServicesReportData[];
  lowProfitMarginItems: ItemsServicesReportData[];
}

export class ItemsServicesReportController {
  /**
   * Get items and services report
   * GET /api/reports/items-services
   */
  static async getItemsServicesReport(req: Request, res: Response) {
    try {
      const { 
        startDate, 
        endDate, 
        companyId,
        type,
        category,
        search,
        page = 1,
        limit = 50,
        sortBy = 'totalRevenue',
        sortOrder = 'desc'
      } = req.query;

      // Date filtering
      const dateFilter: any = {};
      if (startDate) {
        dateFilter.gte = startOfDay(new Date(startDate as string));
      }
      if (endDate) {
        dateFilter.lte = endOfDay(new Date(endDate as string));
      }

      // Build where clause for job items
      const whereClause: any = {};
      if (Object.keys(dateFilter).length > 0) {        whereClause.job = {
          createdAt: dateFilter,
          ...(companyId && { companyId: parseInt(companyId as string) })
        };
      } else if (companyId) {
        whereClause.job = {
          companyId: parseInt(companyId as string)
        };
      }

      if (type) {
        whereClause.isService = type === 'Service';
      }

      if (search) {
        whereClause.OR = [
          { name: { contains: search as string, mode: 'insensitive' } },
          { description: { contains: search as string, mode: 'insensitive' } }
        ];
      }

      // Get aggregated data for items and services
      const jobItems = await prisma.jobItem.findMany({
        where: whereClause,
        include: {
          job: {
            select: {
              id: true,
              createdAt: true,
              status: true,
              companyId: true
            }
          },
          pricebookItem: {
            select: {
              category: true
            }
          }
        }
      });

      // Group and aggregate data by item name
      const itemsMap = new Map<string, {
        id: number;
        name: string;
        description: string;
        category: string;
        type: 'Service' | 'Item';
        quantities: number[];
        prices: number[];
        costs: number[];
        jobs: Set<number>;
      }>();

      jobItems.forEach(item => {
        const key = item.name;
        if (!itemsMap.has(key)) {
          itemsMap.set(key, {
            id: item.id,
            name: item.name,
            description: item.description || '',
            category: item.pricebookItem?.category || 'Uncategorized',
            type: item.isService ? 'Service' : 'Item',
            quantities: [],
            prices: [],
            costs: [],
            jobs: new Set()
          });
        }

        const mapItem = itemsMap.get(key)!;
        mapItem.quantities.push(item.quantity);
        mapItem.prices.push(item.price);
        mapItem.costs.push(item.cost || 0);
        mapItem.jobs.add(item.jobId);
      });

      // Calculate aggregated metrics
      const reportData: ItemsServicesReportData[] = Array.from(itemsMap.values()).map(item => {
        const totalQuantity = item.quantities.reduce((sum, qty) => sum + qty, 0);
        const totalRevenue = item.quantities.reduce((sum, qty, idx) => sum + (qty * item.prices[idx]), 0);
        const totalCost = item.quantities.reduce((sum, qty, idx) => sum + (qty * item.costs[idx]), 0);
        const totalProfit = totalRevenue - totalCost;
        const profitMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;
        const averagePrice = item.prices.length > 0 ? item.prices.reduce((sum, price) => sum + price, 0) / item.prices.length : 0;
        const averageCost = item.costs.length > 0 ? item.costs.reduce((sum, cost) => sum + cost, 0) / item.costs.length : 0;

        return {
          id: item.id,
          name: item.name,
          description: item.description,
          category: item.category,
          type: item.type,
          unitsSold: totalQuantity,
          salesPrice: averagePrice,
          cost: averageCost,
          profitMargin,
          totalRevenue,
          totalCost,
          totalProfit,
          averagePrice,
          averageCost,
          jobsCount: item.jobs.size
        };
      });

      // Filter by category if specified
      const filteredData = category 
        ? reportData.filter(item => item.category === category)
        : reportData;

      // Sort data
      const sortedData = filteredData.sort((a, b) => {
        const aVal = a[sortBy as keyof ItemsServicesReportData] as number;
        const bVal = b[sortBy as keyof ItemsServicesReportData] as number;
        return sortOrder === 'desc' ? bVal - aVal : aVal - bVal;
      });

      // Pagination
      const offset = (parseInt(page as string) - 1) * parseInt(limit as string);
      const paginatedData = sortedData.slice(offset, offset + parseInt(limit as string));

      // Calculate summary metrics
      const summary: ItemsServicesReportSummary = {
        totalRevenue: filteredData.reduce((sum, item) => sum + item.totalRevenue, 0),
        totalCost: filteredData.reduce((sum, item) => sum + item.totalCost, 0),
        totalProfit: filteredData.reduce((sum, item) => sum + item.totalProfit, 0),
        totalProfitMargin: 0,
        totalItemsSold: filteredData.reduce((sum, item) => sum + item.unitsSold, 0),
        servicesCount: filteredData.filter(item => item.type === 'Service').length,
        itemsCount: filteredData.filter(item => item.type === 'Item').length,
        topPerformingItems: sortedData.slice(0, 5),
        lowProfitMarginItems: sortedData
          .filter(item => item.profitMargin >= 0)
          .sort((a, b) => a.profitMargin - b.profitMargin)
          .slice(0, 5)
      };

      summary.totalProfitMargin = summary.totalRevenue > 0 
        ? (summary.totalProfit / summary.totalRevenue) * 100 
        : 0;

      const result = {
        data: paginatedData,
        summary,
        pagination: {
          total: filteredData.length,
          page: parseInt(page as string),
          limit: parseInt(limit as string),
          totalPages: Math.ceil(filteredData.length / parseInt(limit as string))
        }
      };

      const extendedRes = res as ExtendedResponse;
      return extendedRes.successWithoutToast(result);

    } catch (error) {
      console.error('Error generating items and services report:', error);
      const extendedRes = res as ExtendedResponse;
      return extendedRes.sendError(500, 'Error generating items and services report');
    }
  }

  /**
   * Get categories for filtering
   * GET /api/reports/items-services/categories
   */
  static async getCategories(req: Request, res: Response) {
    try {
      const { companyId } = req.query;

      const whereClause: any = {};
      if (companyId) {
        whereClause.companyId = parseInt(companyId as string);
      }

      const categories = await prisma.pricebookItem.findMany({
        where: whereClause,
        select: {
          category: true
        },
        distinct: ['category']
      });

      const uniqueCategories = Array.from(
        new Set(categories.map(c => c.category).filter(Boolean))
      ).sort();

      const extendedRes = res as ExtendedResponse;
      return extendedRes.successWithoutToast(uniqueCategories);

    } catch (error) {
      console.error('Error getting categories:', error);
      const extendedRes = res as ExtendedResponse;
      return extendedRes.sendError(500, 'Error getting categories');
    }
  }
}
