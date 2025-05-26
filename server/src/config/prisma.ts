import { PrismaClient } from '@prisma/client';

// Prevent multiple instances of Prisma Client in development
declare global {
  var prisma: PrismaClient | undefined;
}

const prismaClientOptions: any = {
  log: ['query', 'error', 'warn'],
  errorFormat: 'pretty',
  // Configure connection pooling for better performance
  __internal: {
    engine: {
      // Increase connection pool size for better concurrency
      connectionLimit: 20,
    }
  }
};

export const prisma = global.prisma || new PrismaClient(prismaClientOptions);

if (process.env.NODE_ENV !== 'production') {
  global.prisma = prisma;
}
