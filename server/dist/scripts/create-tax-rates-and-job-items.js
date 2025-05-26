"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient({
    log: ['query', 'info', 'warn'],
});
async function createTaxRates() {
    try {
        console.log('Adding tax rates...');
        // Find first company
        const company = await prisma.company.findFirst();
        if (!company) {
            console.log('No companies found in database.');
            return;
        }
        console.log('Found company:', company.name);
        // Check if tax rates already exist
        const existingTaxRates = await prisma.taxRate.findMany();
        if (existingTaxRates.length > 0) {
            console.log('Tax rates already exist:', existingTaxRates.length);
            console.log('Existing tax rates:', existingTaxRates);
            return;
        }
        // Create tax rates
        const taxRates = await Promise.all([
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
        console.log('Created tax rates:', taxRates);
        // Create sample job items for an existing job
        const job = await prisma.job.findFirst();
        if (!job) {
            console.log('No jobs found in database.');
            return;
        }
        console.log('Found job:', job.id);
        const defaultTaxRate = taxRates.find(tr => tr.isDefault);
        // Create job items
        const jobItems = await Promise.all([
            prisma.jobItem.create({
                data: {
                    name: 'Labor',
                    description: 'Cooktop Maine\nwire harness - 344\nspare module - 122\nSpecial order - 39.95\nLabour - 329.95\n90 days warranty',
                    quantity: 1,
                    price: 833.90,
                    cost: 0,
                    isTaxable: true,
                    isService: true,
                    jobId: job.id,
                    taxRateId: defaultTaxRate === null || defaultTaxRate === void 0 ? void 0 : defaultTaxRate.id
                }
            }),
            prisma.jobItem.create({
                data: {
                    name: 'Parts',
                    description: 'Refrigerator filter',
                    quantity: 1,
                    price: 78.00,
                    cost: 0,
                    isTaxable: true,
                    isService: false,
                    jobId: job.id,
                    taxRateId: defaultTaxRate === null || defaultTaxRate === void 0 ? void 0 : defaultTaxRate.id
                }
            })
        ]);
        console.log('Created job items:', jobItems);
        // Update job totals
        const subtotal = jobItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const tax = jobItems.reduce((sum, item) => {
            if (item.isTaxable && defaultTaxRate) {
                return sum + ((item.price * item.quantity) * (defaultTaxRate.rate / 100));
            }
            return sum;
        }, 0);
        const total = subtotal + tax;
        await prisma.job.update({
            where: { id: job.id },
            data: {
                subtotal,
                tax,
                total,
                balance: total
            }
        });
        console.log('Updated job totals:', { subtotal, tax, total });
    }
    catch (error) {
        console.error('Error creating tax rates and job items:', error);
    }
    finally {
        await prisma.$disconnect();
    }
}
createTaxRates();
