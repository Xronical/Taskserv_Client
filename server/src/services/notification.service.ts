import { Prisma, NotificationType } from '@prisma/client';
import { prisma } from '../config/prisma';

export class NotificationService {
  static async create(data: {
    message: string;
    type: NotificationType;
    recipient?: string;
    jobId?: number;
    clientId?: number;
    companyId: number;
  }) {
    return prisma.notification.create({
      data: {
        ...data,
        company: { connect: { id: data.companyId } },
        ...(data.jobId ? { job: { connect: { id: data.jobId } } } : {}),
        ...(data.clientId ? { client: { connect: { id: data.clientId } } } : {})
      }
    });
  }

  static async list(params: {
    companyId: number;
    limit?: number;
    type?: NotificationType;
    recipient?: string;
    isRead?: boolean;
  }) {
    return prisma.notification.findMany({
      where: {
        companyId: params.companyId,
        ...(params.type ? { type: params.type } : {}),
        ...(params.recipient ? { recipient: params.recipient } : {}),
        ...(typeof params.isRead === 'boolean' ? { isRead: params.isRead } : {})
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: params.limit || 50,
      include: {
        job: {
          select: {
            title: true,
            status: true
          }
        },
        client: {
          select: {
            name: true,
            email: true
          }
        }
      }
    });
  }

  static async markAsRead(id: number, companyId: number) {
    return prisma.notification.update({
      where: {
        id,
        companyId
      },
      data: {
        isRead: true
      }
    });
  }

  static async markAllAsRead(companyId: number, recipient?: string) {
    return prisma.notification.updateMany({
      where: {
        companyId,
        ...(recipient ? { recipient } : {}),
        isRead: false
      },
      data: {
        isRead: true
      }
    });
  }
}
