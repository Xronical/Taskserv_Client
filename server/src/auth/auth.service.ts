import { PrismaClient } from '@prisma/client';
import { prisma } from '../config/prisma';
import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';

interface RegisterDto {
  email: string;
  password: string;
  name: string;
  companyName: string;
}

interface LoginDto {
  email: string;
  password: string;
}

interface UserData {
  id: number;
  email: string;
  name: string;
  role: string;
  isActive: boolean;
  companyId: number;
  createdAt: Date;
  updatedAt: Date;
}

export class AuthService {
  private static prismaClient: PrismaClient = prisma;

  static async register(data: RegisterDto) {
    try {
      // Create company first
      const company = await this.prismaClient.company.create({
        data: {
          name: data.companyName
        }
      });

      const hashedPassword = await bcrypt.hash(data.password, 10);
      const user = await this.prismaClient.user.create({
        data: {
          email: data.email,
          password: hashedPassword,
          name: data.name,
          companyId: company.id,
          role: 'Admin'
        }
      });      const token = jwt.sign(
        { userId: user.id, email: user.email, role: user.role },
        process.env.JWT_SECRET || 'default-secret',
        { expiresIn: '1d' }
      );

      const { password: _, ...userData } = user;
      return { user: userData, token };
    } catch (error: any) {
      if (error?.code === 'P2002') {
        throw new Error('Email already exists');
      }
      throw error;
    }
  }

  static async login(data: LoginDto) {    const user = await this.prismaClient.user.findFirst({
      where: { 
        email: data.email,
        isActive: true
      },
      include: {
        company: true
      }
    });

    if (!user) {
      throw new Error('Invalid credentials');
    }    const isPasswordValid = await bcrypt.compare(data.password, user.password);    if (!isPasswordValid) {
      throw new Error('Invalid credentials');
    }

    // Include role and companyId in the token
    const token = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        role: user.role,
        companyId: user.companyId
      },
      process.env.JWT_SECRET || 'default-secret',
      { expiresIn: '1d' }
    );

    const { password: _, ...userData } = user;
    return { user: userData, token };
  }
}
