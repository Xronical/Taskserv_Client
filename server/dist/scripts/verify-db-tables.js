"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function checkTables() {
    try {
        console.log('CHECKING DATABASE TABLES...');
        // Check TaxRate table
        const taxRates = await prisma.taxRate.findMany();
        console.log(`Found ${taxRates.length} tax rates`);
        if (taxRates.length > 0) {
            console.log('Sample tax rate:', taxRates[0]);
        }
        // Check JobItem table and relationships
        const jobItems = await prisma.jobItem.findMany({
            include: {
                taxRate: true,
                job: true
            }
        });
        console.log(`Found ${jobItems.length} job items`);
        if (jobItems.length > 0) {
            console.log('Sample job item:', jobItems[0]);
        }
        else {
            console.log('No job items found. Creating sample items...');
            // Get first job
            const job = await prisma.job.findFirst();
            if (!job) {
                console.log('No jobs found in database.');
                return;
            }
            console.log('Found job with ID:', job.id);
            // Get default tax rate
            const defaultTaxRate = taxRates.find(tr => tr.isDefault) || taxRates[0];
            if (!defaultTaxRate) {
                console.log('No tax rate found. Please create tax rates first.');
                return;
            }
            // Create sample job items
            const jobItem1 = await prisma.jobItem.create({
                data: {
                    name: 'Labor',
                    description: 'Cooktop Maine\\nwire harness - 344\\nspare module - 122\\nSpecial order - 39.95\\nLabour - 329.95\\n90 days warranty',
                    quantity: 1,
                    price: 833.90,
                    cost: 0,
                    isTaxable: true,
                    isService: true,
                    jobId: job.id,
                    taxRateId: defaultTaxRate.id
                }
            });
            const jobItem2 = await prisma.jobItem.create({
                data: {
                    name: 'Parts',
                    description: 'Refrigerator filter',
                    quantity: 1,
                    price: 78.00,
                    cost: 0,
                    isTaxable: true,
                    isService: false,
                    jobId: job.id,
                    taxRateId: defaultTaxRate.id
                }
            });
            console.log('Created job items:', [jobItem1, jobItem2]);
            // Update job totals
            const subtotal = jobItem1.price + jobItem2.price;
            const tax = (defaultTaxRate.rate / 100) * subtotal;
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
    }
    catch (error) {
        console.error('ERROR:', error);
    }
    finally {
        await prisma.$disconnect();
        console.log('Database disconnected.');
    }
}
checkTables().then(() => {
    console.log('SCRIPT COMPLETED!');
});
