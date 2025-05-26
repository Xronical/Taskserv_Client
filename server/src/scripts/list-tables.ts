import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function listTables() {
  try {
    console.log('Checking tables in database...');
    
    const tables = await prisma.$queryRaw`
      SELECT tablename 
      FROM pg_tables 
      WHERE schemaname = 'public'
      ORDER BY tablename;
    `;
    
    console.log('Tables in database:', tables);
    
    // Check if JobItem and TaxRate tables exist
    const jobItemTable = (tables as any[]).find(t => t.tablename === 'JobItem' || t.tablename === 'jobitem');
    const taxRateTable = (tables as any[]).find(t => t.tablename === 'TaxRate' || t.tablename === 'taxrate');
    
    console.log('JobItem table exists:', !!jobItemTable);
    console.log('TaxRate table exists:', !!taxRateTable);
    
  } catch (error) {
    console.error('Error listing tables:', error);
  } finally {
    await prisma.$disconnect();
  }
}

listTables().catch(console.error);
