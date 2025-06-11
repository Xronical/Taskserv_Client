import { prisma } from '../config/prisma';
import { AuditLog, User } from '@prisma/client';

export interface AuditLogCreateInput {
  action: string;
  userId?: number;
  companyId: number;
  details?: Record<string, any>;
  resourceType?: string;
  resourceId?: number;
  ipAddress?: string;
  userAgent?: string;
}

export interface AuditLogFilters {
  userId?: number;
  action?: string;
  resourceType?: string;
  dateFrom?: Date;
  dateTo?: Date;
  page?: number;
  limit?: number;
}

export interface AuditLogWithUser extends AuditLog {
  user?: {
    id: number;
    name: string;
    email: string;
    role: string;
  } | null;
}

export class AuditLogService {
  /**
   * Create a new audit log entry
   */
  static async create(data: AuditLogCreateInput): Promise<AuditLog> {
    try {
      return await prisma.auditLog.create({
        data: {
          action: data.action,
          userId: data.userId,
          companyId: data.companyId,
          details: data.details || {},
          resourceType: data.resourceType,
          resourceId: data.resourceId,
          ipAddress: data.ipAddress,
          userAgent: data.userAgent,
          createdAt: new Date()
        }
      });
    } catch (error) {
      console.error('Failed to create audit log:', error);
      throw error;
    }
  }

  /**
   * Create audit log entry with error handling (fire and forget)
   */
  static async createSafe(data: AuditLogCreateInput): Promise<void> {
    try {
      await this.create(data);
    } catch (error) {
      console.error('Failed to create audit log (safe mode):', error);
      // Don't throw error in safe mode
    }
  }

  /**
   * Get audit logs with filtering and pagination
   */
  static async findMany(companyId: number, filters: AuditLogFilters = {}) {
    const {
      userId,
      action,
      resourceType,
      dateFrom,
      dateTo,
      page = 1,
      limit = 50
    } = filters;

    const skip = (page - 1) * limit;

    const where: any = {
      companyId
    };

    if (userId) {
      where.userId = userId;
    }

    if (action) {
      where.action = {
        contains: action,
        mode: 'insensitive'
      };
    }

    if (resourceType) {
      where.resourceType = resourceType;
    }

    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) {
        where.createdAt.gte = dateFrom;
      }
      if (dateTo) {
        where.createdAt.lte = dateTo;
      }
    }

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        },
        skip,
        take: limit
      }),
      prisma.auditLog.count({ where })
    ]);

    return {
      logs,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  /**
   * Get audit log statistics
   */
  static async getStats(companyId: number, days: number = 30) {
    const dateFrom = new Date();
    dateFrom.setDate(dateFrom.getDate() - days);

    const [actionStats, totalLogs, userStats] = await Promise.all([
      // Action breakdown
      prisma.auditLog.groupBy({
        by: ['action'],
        where: {
          companyId,
          createdAt: {
            gte: dateFrom
          }
        },
        _count: {
          action: true
        },
        orderBy: {
          _count: {
            action: 'desc'
          }
        }
      }),
      
      // Total logs count
      prisma.auditLog.count({
        where: {
          companyId,
          createdAt: {
            gte: dateFrom
          }
        }
      }),

      // User activity breakdown
      prisma.auditLog.groupBy({
        by: ['userId'],
        where: {
          companyId,
          userId: {
            not: null
          },
          createdAt: {
            gte: dateFrom
          }
        },
        _count: {
          userId: true
        },
        orderBy: {
          _count: {
            userId: 'desc'
          }
        },
        take: 10
      })
    ]);

    // Get user details for top active users
    const userIds = userStats.map(stat => stat.userId).filter(id => id !== null) as number[];
    const users = await prisma.user.findMany({
      where: {
        id: {
          in: userIds
        }
      },
      select: {
        id: true,
        name: true,
        email: true
      }
    });

    const userActivityWithDetails = userStats.map(stat => {
      const user = users.find(u => u.id === stat.userId);
      return {
        userId: stat.userId,
        userName: user?.name || 'Unknown',
        userEmail: user?.email || 'Unknown',
        count: stat._count.userId
      };
    });

    return {
      totalLogs,
      period: `${days} days`,
      actionBreakdown: actionStats.map(stat => ({
        action: stat.action,
        count: stat._count.action
      })),
      topUsers: userActivityWithDetails
    };
  }

  /**
   * Get recent activity for a specific resource
   */
  static async getResourceActivity(
    companyId: number, 
    resourceType: string, 
    resourceId: number,
    limit: number = 20
  ) {
    return await prisma.auditLog.findMany({
      where: {
        companyId,
        resourceType,
        resourceId
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: limit
    });
  }

  /**
   * Clean up old audit logs (for maintenance)
   */
  static async cleanup(companyId: number, daysToKeep: number = 365) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    const deletedCount = await prisma.auditLog.deleteMany({
      where: {
        companyId,
        createdAt: {
          lt: cutoffDate
        }
      }
    });

    return {
      deletedCount: deletedCount.count,
      cutoffDate
    };
  }
}
