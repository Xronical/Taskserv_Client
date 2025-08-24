import { PrismaClient } from '@prisma/client';
import { green, blue, yellow, red } from 'chalk';

const prisma = new PrismaClient();

async function addTaxRates() {
  console.log(blue('\n🔄 Adding default tax rates...\n'));

  try {
    // Get the company
    const company = await prisma.company.findFirst();
    
    if (!company) {
      throw new Error('No company found in the database');
    }

    // Create default tax rates only if they don't exist
    const existingTaxRates = await prisma.taxRate.findMany();
    
    if (existingTaxRates.length === 0) {
      // Create default tax rates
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
      console.log(green('✓ Created tax rates:'), yellow(taxRates.map(tr => tr.name)));
    } else {
      console.log(yellow('ℹ Tax rates already exist. Skipping creation.'));
    }

    console.log(blue('\n✅ Tax rates setup completed successfully!\n'));
  } catch (error) {
    console.error(red('\n❌ Tax rates setup failed:'), error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

addTaxRates()
  .catch(e => {
    console.error(e);
    process.exit(1);
  });
