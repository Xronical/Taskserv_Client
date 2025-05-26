"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient({
    log: ['query', 'info', 'warn', 'error'],
});
async function insertTaxRates() {
    try {
        console.log('Inserting tax rates directly...');
        // Get the first company
        const company = await prisma.company.findFirst();
        if (!company) {
            throw new Error('No company found in the database');
        }
        console.log('Found company:', company);
        // Create SQL statement for debugging
        const sql = `
    INSERT INTO "TaxRate" ("name", "rate", "description", "isDefault", "isActive", "companyId", "isGrouped", "createdAt", "updatedAt")
    VALUES ('Standard Sales Tax', 8.25, 'Default sales tax rate', true, true, ${company.id}, false, NOW(), NOW());
    
    INSERT INTO "TaxRate" ("name", "rate", "description", "isDefault", "isActive", "companyId", "isGrouped", "createdAt", "updatedAt")
    VALUES ('Reduced Rate', 5.0, 'Reduced tax rate for certain services', false, true, ${company.id}, false, NOW(), NOW());
    
    INSERT INTO "TaxRate" ("name", "rate", "description", "isDefault", "isActive", "companyId", "isGrouped", "createdAt", "updatedAt")
    VALUES ('Non-Taxable', 0.0, 'Items exempt from tax', false, true, ${company.id}, false, NOW(), NOW());
    `;
        console.log('SQL for manual insertion:', sql);
        // Use Prisma to create the tax rates
        await prisma.$transaction([
            prisma.taxRate.create({
                data: {
                    name: 'Standard Sales Tax',
                    rate: 8.25,
                    description: 'Default sales tax rate',
                    isDefault: true,
                    companyId: company.id
                }
            }),
            prisma.taxRate.create({
                data: {
                    name: 'Reduced Rate',
                    rate: 5.0,
                    description: 'Reduced tax rate for certain services',
                    companyId: company.id
                }
            }),
            prisma.taxRate.create({
                data: {
                    name: 'Non-Taxable',
                    rate: 0.0,
                    description: 'Items exempt from tax',
                    companyId: company.id
                }
            })
        ]);
        console.log('Tax rates inserted successfully!');
        // Check if they were added
        const taxRates = await prisma.taxRate.findMany();
        console.log('Tax rates in database:', taxRates);
    }
    catch (error) {
        console.error('Error inserting tax rates:', error);
    }
    finally {
        await prisma.$disconnect();
        console.log('Database connection closed.');
    }
}
insertTaxRates().catch(err => {
    console.error('Unhandled error in script:', err);
    process.exit(1);
});
