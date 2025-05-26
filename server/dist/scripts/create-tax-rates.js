"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function createTaxRates() {
    try {
        console.log('Creating default tax rates...');
        // Get the first company
        const company = await prisma.company.findFirst();
        if (!company) {
            throw new Error('No company found in the database');
        }
        console.log('Found company:', company.name);
        // Create default tax rates
        const standardTax = await prisma.taxRate.create({
            data: {
                name: 'Standard Sales Tax',
                rate: 8.25,
                description: 'Default sales tax rate',
                isDefault: true,
                companyId: company.id
            }
        });
        console.log('Created tax rate:', standardTax);
        const reducedTax = await prisma.taxRate.create({
            data: {
                name: 'Reduced Rate',
                rate: 5.0,
                description: 'Reduced tax rate for certain services',
                isDefault: false,
                companyId: company.id
            }
        });
        console.log('Created tax rate:', reducedTax);
        const noTax = await prisma.taxRate.create({
            data: {
                name: 'Non-Taxable',
                rate: 0.0,
                description: 'Items exempt from tax',
                isDefault: false,
                companyId: company.id
            }
        });
        console.log('Created tax rate:', noTax);
        console.log('Tax rates created successfully!');
    }
    catch (error) {
        console.error('Error creating tax rates:', error);
    }
    finally {
        await prisma.$disconnect();
        console.log('Database connection closed.');
    }
}
createTaxRates().catch(err => {
    console.error('Unhandled error in script:', err);
    process.exit(1);
});
