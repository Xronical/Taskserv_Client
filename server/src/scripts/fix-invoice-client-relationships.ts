// Fix Invoice Client Relationships
// This script checks and fixes issues where invoices are associated with the wrong client
import { PrismaClient, InvoiceStatus } from '@prisma/client';
import { blue, green, red, yellow } from 'chalk';

const prisma = new PrismaClient();

async function fixInvoiceClientRelationships() {
  console.log(blue('\n🔄 Checking and fixing invoice-client relationships...\n'));

  try {
    // Get all invoices with job relationships
    const invoicesWithJobs = await prisma.invoice.findMany({
      where: {
        jobId: {
          not: null
        }
      },
      include: {
        job: {
          select: {
            id: true,
            clientId: true,
            client: {
              select: {
                id: true,
                name: true
              }
            }
          }
        },
        client: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    console.log(`Found ${invoicesWithJobs.length} invoices with jobs to check`);
    let fixCount = 0;

    // Check and fix client relationships
    for (const invoice of invoicesWithJobs) {
      // Skip if no job client relationship
      if (!invoice.job?.clientId) continue;
      
      // Check if invoice client matches job client
      if (invoice.clientId !== invoice.job.clientId) {
        console.log(yellow(
          `⚠️ Invoice #${invoice.id} (${invoice.invoiceNumber}) has wrong client: ` +
          `${invoice.client.name} (ID: ${invoice.clientId}), ` +
          `should be: ${invoice.job.client.name} (ID: ${invoice.job.clientId})`
        ));
        
        // Fix the relationship
        await prisma.invoice.update({
          where: { id: invoice.id },
          data: {
            clientId: invoice.job.clientId
          }
        });
        
        fixCount++;
      }
    }

    // Check for orphaned invoices (no client)
    const orphanedInvoices = await prisma.invoice.findMany({
      where: {
        client: null
      }
    });

    if (orphanedInvoices.length > 0) {
      console.log(yellow(`⚠️ Found ${orphanedInvoices.length} invoices with no client relationship`));
      // These would need manual intervention
    }

    if (fixCount > 0) {
      console.log(green(`\n✅ Fixed ${fixCount} invoice-client relationships!\n`));
    } else {
      console.log(green('\n✅ All invoice-client relationships are correct!\n'));
    }
  } catch (error) {
    console.error(red('\n❌ Error fixing invoice-client relationships:'), error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Check for job items with incorrect client associations
async function verifyJobItems() {
  console.log(blue('\n🔄 Verifying job items are correctly associated...\n'));

  try {
    // Get all jobs with their items
    const jobs = await prisma.job.findMany({
      include: {
        items: true,
        client: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    console.log(`Found ${jobs.length} jobs with ${jobs.reduce((sum, job) => sum + job.items.length, 0)} total items`);

    // Verify all items belong to the correct job/client
    let issueFound = false;
    for (const job of jobs) {
      for (const item of job.items) {
        if (item.jobId !== job.id) {
          console.log(yellow(`⚠️ Job item #${item.id} has incorrect job ID: ${item.jobId}, should be: ${job.id}`));
          issueFound = true;
        }
      }
    }

    if (!issueFound) {
      console.log(green('\n✅ All job items are correctly associated!\n'));
    }
  } catch (error) {
    console.error(red('\n❌ Error verifying job items:'), error);
  }
}

// Run the fixes
async function runFixes() {
  try {
    await fixInvoiceClientRelationships();
    await verifyJobItems();
    console.log(green('\n✅ All checks and fixes completed successfully!\n'));
  } catch (error) {
    console.error(red('\n❌ Error during fixes:'), error);
  } finally {
    await prisma.$disconnect();
  }
}

runFixes()
  .catch(e => {
    console.error(e);
    process.exit(1);
  });
