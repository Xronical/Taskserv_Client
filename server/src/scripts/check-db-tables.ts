import { PrismaClient } from '@prisma/client';
import util from 'util';

const prisma = new PrismaClient();

async function checkDatabaseModels() {
  try {
    console.log('Checking database models...');
    
    // List available models in Prisma client
    console.log('Available models in Prisma client:');
    console.log(Object.keys(prisma));
    
    // Try to query the database using raw SQL
    const result = await prisma.$queryRaw`
      SELECT tablename FROM pg_tables 
      WHERE schemaname = 'public'
    `;
    
    console.log('Tables in database:', util.inspect(result, { depth: null }));
    
  } catch (error) {
    console.error('Error checking database models:', error);
  } finally {
    await prisma.$disconnect();
    console.log('Database connection closed.');
  }
}

checkDatabaseModels().catch(err => {
  console.error('Unhandled error in script:', err);
  process.exit(1);
});
