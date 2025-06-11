import { Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { handleError } from '../errors';
import { parseISO, isValid } from 'date-fns';

/**
 * Generate a payments report with aggregated data
 * 
 * @route GET /reports/payment/report
 * @param req Request with query params: from, to, method
 * @param res Response with payments report data
 */
export const generatePaymentsReport = async (req: Request, res: Response) => {
  try {
    const { from, to, method } = req.query;
    const companyId = req.user?.companyId;
    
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
    }    // Build filter conditions
    const filterConditions: any = {
      companyId,
      paymentDate: {
        gte: startDate,
        lte: endDate
      },
      isDeleted: false
    };    // Add payment method filter if provided
    if (method) {
      filterConditions.paymentMethod = method;
    }

    // Fetch payments with related data
    const payments = await prisma.payment.findMany({
      where: filterConditions,
      orderBy: {
        paymentDate: 'desc'
      },
      select: {        id: true,
        amount: true,
        paymentDate: true,
        paymentMethod: true,
        transactionId: true,
        status: true,
        description: true,
        tip: true,
        client: {
          select: {
            id: true,
            name: true
          }
        },
        job: {
          select: {
            id: true,
            jobType: {
              select: {
                id: true,
                name: true
              }
            }
          }
        },
        collectedBy: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    // Calculate payment statistics
    const totalAmount = payments.reduce((sum, payment) => sum + payment.amount, 0);
    const totalTips = payments.reduce((sum, payment) => sum + (payment.tip || 0), 0);

    return res.status(200).json({
      success: true,
      data: payments,
      statistics: {
        totalAmount,
        totalTips
      },
      message: 'Payments report generated successfully'
    });
  } catch (error) {
    handleError(error, req, res);
  }
};

/**
 * Get payment statistics for dashboard
 * 
 * @route GET /reports/payment/statistics
 * @param req Request
 * @param res Response with payment statistics
 */
export const getPaymentStatistics = async (req: Request, res: Response) => {
  try {
    const companyId = req.user?.companyId;
    
    if (!companyId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized: Company ID not found in user session'
      });
    }

    // Get current month's start date
    const today = new Date();
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    // Calculate payment statistics for current month
    const monthlyPayments = await prisma.payment.findMany({
      where: {
        companyId,
        paymentDate: {
          gte: firstDayOfMonth,
          lte: today
        },
        isDeleted: false
      }
    });

    // Calculate total amount and tips
    const totalAmount = monthlyPayments.reduce((sum, payment) => sum + payment.amount, 0);
    const totalTips = monthlyPayments.reduce((sum, payment) => sum + (payment.tip || 0), 0);

    // Count payments by method
    const paymentMethodCounts: Record<string, number> = {};
    monthlyPayments.forEach(payment => {
      const method = payment.paymentMethod;
      paymentMethodCounts[method] = (paymentMethodCounts[method] || 0) + 1;
    });

    return res.status(200).json({
      success: true,
      data: {
        totalAmount,
        totalTips,
        paymentCount: monthlyPayments.length,
        methodBreakdown: paymentMethodCounts
      },
      message: 'Payment statistics retrieved successfully'
    });
  } catch (error) {
    handleError(error, req, res);
  }
};

/**
 * Get all payment methods
 * 
 * @route GET /reports/payment/methods
 * @param req Request
 * @param res Response with payment methods
 */
export const getPaymentMethods = async (req: Request, res: Response) => {
  try {
    const companyId = req.user?.companyId;
    
    if (!companyId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized: Company ID not found in user session'
      });
    }

    // Get distinct payment methods
    const paymentMethods = await prisma.payment.findMany({
      where: {
        companyId,
        isDeleted: false
      },
      distinct: ['paymentMethod'],
      select: {
        paymentMethod: true
      }
    });

    // Extract method names
    const methods = paymentMethods.map(p => p.paymentMethod);

    return res.status(200).json({
      success: true,
      data: methods,
      message: 'Payment methods retrieved successfully'
    });
  } catch (error) {
    handleError(error, req, res);
  }
};
