import { Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { handleError } from '../errors';
import { parseISO, isValid } from 'date-fns';

/**
 * Generate a tax report with aggregated data
 * 
 * @route GET /reports/tax
 * @param req Request with query params: from, to, paid (boolean)
 * @param res Response with tax report data
 */
export const generateTaxReport = async (req: Request, res: Response) => {
  try {
    const { from, to, paid } = req.query;
    const companyId = req.companyId;
    
    if (!companyId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized: Company ID not found in user session'
      });
    }

    // Validate date inputs
    let startDate = from ? parseISO(from as string) : new Date(0);
    let endDate = to ? parseISO(to as string) : new Date();

    if (!isValid(startDate)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid start date format' 
      });
    }
    
    if (!isValid(endDate)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid end date format' 
      });
    }
    
    // Convert paid query parameter to boolean
    const isPaid = paid === 'true';

    // Use Prisma's query builder instead of raw SQL
    const taxReport = await prisma.taxRate.findMany({
      where: {
        companyId: companyId,
      },
      select: {
        id: true,
        name: true,
        description: true,
        rate: true,
        jobItems: {
          where: {
            createdAt: {
              gte: startDate,
              lte: endDate
            },
            job: isPaid ? {
              payments: {
                some: {
                  status: 'Completed'
                }
              }
            } : undefined
          }
        }
      }
    });    // Transform the data to match the expected format
    const formattedReport = taxReport.map(tax => ({
      id: tax.id,
      name: tax.name,
      description: tax.description,
      rate: tax.rate, // Use the rate as is
      amount: tax.jobItems.reduce((sum, item) => sum + (item.taxAmount || 0), 0),
      jobCount: new Set(tax.jobItems.map(item => item.jobId)).size
    }));

    return res.status(200).json({
      success: true,
      data: formattedReport,
      message: 'Tax report generated successfully'
    });
  } catch (error) {
    handleError(error, req, res);
  }
};

/**
 * Get tax statistics for dashboard
 * 
 * @route GET /reports/tax/statistics
 * @param req Request
 * @param res Response with statistics
 */
export const getTaxStatistics = async (req: Request, res: Response) => {
  try {
    const companyId = req.companyId;
    
    // Get current month stats
    const currentMonthStart = new Date();
    currentMonthStart.setDate(1);
    currentMonthStart.setHours(0, 0, 0, 0);

    const currentMonthEnd = new Date();
    currentMonthEnd.setMonth(currentMonthEnd.getMonth() + 1, 0);
    currentMonthEnd.setHours(23, 59, 59, 999);

    // Get previous month stats
    const prevMonthStart = new Date(currentMonthStart);
    prevMonthStart.setMonth(prevMonthStart.getMonth() - 1);
    
    const prevMonthEnd = new Date(currentMonthStart);
    prevMonthEnd.setDate(0);
    prevMonthEnd.setHours(23, 59, 59, 999);

    // Current month total tax
    const currentMonthTax = await prisma.jobItem.aggregate({
      _sum: { taxAmount: true },
      where: {
        job: { companyId },
        createdAt: {
          gte: currentMonthStart,
          lte: currentMonthEnd
        }
      }
    });

    // Previous month total tax
    const prevMonthTax = await prisma.jobItem.aggregate({
      _sum: { taxAmount: true },
      where: {
        job: { companyId },
        createdAt: {
          gte: prevMonthStart,
          lte: prevMonthEnd
        }
      }
    });

    // Top tax rates
    const topTaxRates = await prisma.$queryRaw`
      SELECT 
        tr.name, 
        COALESCE(SUM(ji.taxAmount), 0) AS amount
      FROM "TaxRate" tr
      LEFT JOIN "JobItem" ji ON ji.taxRateId = tr.id
      WHERE tr.companyId = ${companyId}
        AND ji.createdAt BETWEEN ${currentMonthStart} AND ${currentMonthEnd}
      GROUP BY tr.id
      ORDER BY amount DESC
      LIMIT 5
    `;

    return res.status(200).json({
      success: true,
      data: {
        currentMonthTotal: currentMonthTax._sum.taxAmount || 0,
        prevMonthTotal: prevMonthTax._sum.taxAmount || 0,
        percentChange: prevMonthTax._sum.taxAmount 
          ? ((currentMonthTax._sum.taxAmount || 0) - (prevMonthTax._sum.taxAmount || 0)) / (prevMonthTax._sum.taxAmount || 1) * 100
          : 0,
        topTaxRates
      },
      message: 'Tax statistics retrieved successfully'
    });
    
  } catch (error) {
    handleError(error, req, res);
  }
};

/**
 * Get tax breakdown for a specific job
 * 
 * @route GET /reports/tax/job/:jobId
 * @param req Request with jobId parameter
 * @param res Response with job tax breakdown
 */
export const getJobTaxBreakdown = async (req: Request, res: Response) => {
  try {
    const { jobId } = req.params;
    const companyId = req.companyId;

    // Validate job belongs to company
    const job = await prisma.job.findFirst({
      where: { 
        id: parseInt(jobId),
        companyId 
      }
    });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    // Get job items with tax details
    const taxBreakdown = await prisma.jobItem.findMany({
      where: { 
        jobId: parseInt(jobId),
        taxRateId: { not: null }
      },
      select: {
        id: true,
        name: true,
        price: true,
        quantity: true,
        taxAmount: true,
        total: true,
        taxRate: {
          select: {
            id: true,
            name: true,
            rate: true,
            description: true
          }
        }
      }
    });
      // Get job totals
    const jobTotals = await prisma.job.findUnique({
      where: { id: parseInt(jobId) },
      select: {
        subtotal: true,
        tax: true,
        total: true
      }
    });

    return res.status(200).json({
      success: true,
      data: {
        items: taxBreakdown,
        totals: jobTotals
      },
      message: 'Job tax breakdown retrieved successfully'
    });
    
  } catch (error) {
    handleError(error, req, res);
  }
};
