import { prisma } from '../config/prisma';
import { Role, User } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

export class UserService {
  static async findAll(companyId: number) {
    return prisma.user.findMany({
      where: {
        companyId,
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        companyId: true,
        // Exclude password
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  static async inviteUser(data: {
    email: string;
    name: string;
    role: Role;
    companyId: number;
  }) {
    // Generate a temporary password
    const tempPassword = crypto.randomBytes(16).toString('hex');
    const hashedPassword = await bcrypt.hash(tempPassword, 12);

    const user = await prisma.user.create({
      data: {
        ...data,
        password: hashedPassword,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        companyId: true,
        // Exclude password
      },
    });

    // TODO: Send invitation email with temporary password
    // This would typically be handled by an email service

    return {
      user,
      tempPassword, // In production, this should only be sent via email
    };
  }

  static async findById(id: number, companyId: number) {
    return prisma.user.findFirst({
      where: {
        id,
        companyId,
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        companyId: true,
      },
    });
  }

  static async deactivateUser(id: number, companyId: number) {
    return prisma.user.update({
      where: {
        id,
      },
      data: {
        isActive: false,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        companyId: true,
      },
    });
  }
}
