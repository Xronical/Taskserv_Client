"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient({
    log: ['query', 'info', 'warn', 'error'],
});
async function checkTables() {
    try {
        console.log('Checking database tables...');
        // Query to list all tables in PostgreSQL
        const tables = await prisma.$queryRaw `
      SELECT tablename 
      FROM pg_tables 
      WHERE schemaname = 'public'
    `;
        console.log('Tables in database:', tables);
        // Check if JobItem and TaxRate tables exist
        const jobItemsExist = await prisma.$queryRaw `
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'JobItem'
      ) as exists
    `;
        const taxRatesExist = await prisma.$queryRaw `
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'TaxRate'
      ) as exists
    `;
        console.log('JobItem table exists:', jobItemsExist);
        console.log('TaxRate table exists:', taxRatesExist);
        // If tables exist, check if they have data
        if (jobItemsExist[0].exists) {
            const jobItemsCount = await prisma.$queryRaw `SELECT COUNT(*) FROM "JobItem"`;
            console.log('JobItem count:', jobItemsCount);
        }
        if (taxRatesExist[0].exists) {
            const taxRatesCount = await prisma.$queryRaw `SELECT COUNT(*) FROM "TaxRate"`;
            console.log('TaxRate count:', taxRatesCount);
        }
    }
    catch (error) {
        console.error('Error checking tables:', error);
    }
    finally {
        await prisma.$disconnect();
    }
}
checkTables();
