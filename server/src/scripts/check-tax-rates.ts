import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkTaxRates() {
  try {
    console.log('Checking database for tax rates...');
    
    // Check if tax rates exist
    const taxRates = await prisma.taxRate.findMany();
    
    console.log('Tax Rates in Database:', JSON.stringify(taxRates, null, 2));
    console.log(`Found ${taxRates.length} tax rates`);
    
    if (taxRates.length === 0) {
      console.log('No tax rates found. Please run the add-tax-rates.ts script.');
    }
  } catch (error) {
    console.error('Error checking tax rates:', error);
  } finally {
    await prisma.$disconnect();
    console.log('Database connection closed.');
  }
}

checkTaxRates().catch(err => {
  console.error('Unhandled error in script:', err);
  process.exit(1);
});
