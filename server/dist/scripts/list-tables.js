"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function listTables() {
    try {
        console.log('Checking tables in database...');
        const tables = await prisma.$queryRaw `
      SELECT tablename 
      FROM pg_tables 
      WHERE schemaname = 'public'
      ORDER BY tablename;
    `;
        console.log('Tables in database:', tables);
        // Check if JobItem and TaxRate tables exist
        const jobItemTable = tables.find(t => t.tablename === 'JobItem' || t.tablename === 'jobitem');
        const taxRateTable = tables.find(t => t.tablename === 'TaxRate' || t.tablename === 'taxrate');
        console.log('JobItem table exists:', !!jobItemTable);
        console.log('TaxRate table exists:', !!taxRateTable);
    }
    catch (error) {
        console.error('Error listing tables:', error);
    }
    finally {
        await prisma.$disconnect();
    }
}
listTables().catch(console.error);
