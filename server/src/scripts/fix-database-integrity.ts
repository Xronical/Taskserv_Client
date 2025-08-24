import { PrismaClient, InvoiceStatus } from '@prisma/client';
import { blue, green, red, yellow } from 'chalk';

const prisma = new PrismaClient();

async function fixDatabaseIntegrity() {
  console.log(blue('\n🔄 Checking and fixing database integrity issues...\n'));

  try {
    // 1. Check and fix invoices
    await fixInvoices();
    
    // 2. Check and fix payments
    await fixPayments();
    
    // 3. Update job totals
    await updateJobTotals();

    console.log(green('\n✅ Database integrity check and fixes completed successfully!\n'));
  } catch (error) {
    console.error(red('\n❌ Error fixing database integrity:'), error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

async function fixInvoices() {
  console.log('Checking invoices...');
  
  // Get all invoices and their payments
  const invoices = await prisma.invoice.findMany({
    include: {
      payments: {
        where: {
          isDeleted: false,
          status: 'Completed'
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

  console.log(`Found ${invoices.length} invoices to check`);
  let fixCount = 0;

  for (const invoice of invoices) {
    // Calculate total paid amount
    const paidAmount = invoice.payments.reduce((sum, payment) => {
      return sum + (payment.amount + (payment.tip || 0));
    }, 0);

    // Determine correct status
    let correctStatus = invoice.status;
    if (paidAmount >= invoice.total || invoice.balance <= 0) {
      correctStatus = InvoiceStatus.Paid;
    } else if (paidAmount > 0) {
      correctStatus = InvoiceStatus.PartiallyPaid;
    }

    // Fix invoice if status is incorrect
    if (invoice.balance <= 0 && invoice.status !== InvoiceStatus.Paid) {
      console.log(yellow(`⚠️ Invoice #${invoice.id} (Client: ${invoice.client.name}) has zero/negative balance but status is ${invoice.status}`));
      await prisma.invoice.update({
        where: { id: invoice.id },
        data: {
          status: InvoiceStatus.Paid,
          paidAt: new Date()
        }
      });
      fixCount++;
    } else if (invoice.status !== correctStatus) {
      console.log(yellow(`⚠️ Invoice #${invoice.id} (Client: ${invoice.client.name}) has incorrect status ${invoice.status}, should be ${correctStatus}`));
      await prisma.invoice.update({
        where: { id: invoice.id },
        data: {
          status: correctStatus,
          paidAt: correctStatus === InvoiceStatus.Paid ? new Date() : undefined
        }
      });
      fixCount++;
    }

    // Fix balance if it doesn't match (total - paid amount)
    const correctBalance = Number(Math.max(0, invoice.total - paidAmount).toFixed(2));
    if (Math.abs(invoice.balance - correctBalance) > 0.01) { // Using 0.01 to handle floating point precision
      console.log(yellow(`⚠️ Invoice #${invoice.id} (Client: ${invoice.client.name}) has incorrect balance ${invoice.balance}, should be ${correctBalance}`));
      await prisma.invoice.update({
        where: { id: invoice.id },
        data: { balance: correctBalance }
      });
      fixCount++;
    }
  }

  console.log(green(`✓ Fixed ${fixCount} invoice(s)`));
}

async function fixPayments() {
  console.log('Checking payments...');
  
  // Get all payments
  const payments = await prisma.payment.findMany({
    where: {
      isDeleted: false
    },
    include: {
      client: {
        select: {
          id: true,
          name: true
        }
      }
    }
  });

  console.log(`Found ${payments.length} payments to check`);
  let fixCount = 0;

  for (const payment of payments) {
    // Make sure payment has correct status
    if (payment.status !== 'Completed' && payment.status !== 'Failed' && 
        payment.status !== 'Pending' && payment.status !== 'Refunded' && 
        payment.status !== 'Voided') {
      console.log(yellow(`⚠️ Payment #${payment.id} (Client: ${payment.client?.name || 'Unknown'}) has invalid status: ${payment.status}`));
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: 'Completed'
        }
      });
      fixCount++;
    }
  }

  console.log(green(`✓ Fixed ${fixCount} payment(s)`));
}

async function updateJobTotals() {
  console.log('Updating job totals...');
  
  // Get all jobs
  const jobs = await prisma.job.findMany({
    include: {
      items: {
        include: {
          taxRate: true
        }
      },
      payments: {
        where: {
          isDeleted: false,
          status: 'Completed'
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

  console.log(`Found ${jobs.length} jobs to update`);
  let fixCount = 0;

  for (const job of jobs) {
    // Calculate subtotal (price * quantity - discount) for all items
    const subtotal = job.items.reduce((sum, item) => {
      const lineTotal = (item.price * item.quantity);
      const lineDiscount = item.discount || 0;
      return sum + (lineTotal - lineDiscount);
    }, 0);

    // Calculate tax
    const tax = job.items.reduce((sum, item) => {
      if (!item.isTaxable) return sum;
      
      const taxRate = item.taxRate?.rate || 0;
      const lineTotal = (item.price * item.quantity);
      const lineDiscount = item.discount || 0;
      return sum + ((lineTotal - lineDiscount) * (taxRate / 100));
    }, 0);

    // Calculate total
    const total = Number((subtotal + tax).toFixed(2));

    // Calculate amount paid from completed payments
    const paidAmount = job.payments.reduce((sum, payment) => {
      return sum + (payment.amount + (payment.tip || 0));
    }, 0);

    const balance = Number(Math.max(0, total - paidAmount).toFixed(2));

    // Check if values need updating (handling null values safely)
    const currentSubtotal = job.subtotal || 0;
    const currentTax = job.tax || 0;
    const currentTotal = job.total || 0;
    const currentBalance = job.balance || 0;

    if (Math.abs(currentSubtotal - subtotal) > 0.01 || 
        Math.abs(currentTax - tax) > 0.01 || 
        Math.abs(currentTotal - total) > 0.01 || 
        Math.abs(currentBalance - balance) > 0.01) {
      
      console.log(yellow(`⚠️ Job #${job.id} (Client: ${job.client.name}) has incorrect totals, updating...`));
      
      // Update the job with new totals
      await prisma.job.update({
        where: { id: job.id },
        data: {
          subtotal: Number(subtotal.toFixed(2)),
          tax: Number(tax.toFixed(2)),
          total,
          balance
        }
      });
      
      fixCount++;
    }
  }

  console.log(green(`✓ Fixed ${fixCount} job totals`));
}

// Check and fix invoice client IDs
async function fixInvoiceClientIds() {
  console.log('Checking invoice client IDs...');
  
  // Get all invoices with their jobs
  const invoices = await prisma.invoice.findMany({
    include: {
      job: {
        select: {
          id: true,
          clientId: true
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

  console.log(`Found ${invoices.length} invoices to check`);
  let fixCount = 0;

  for (const invoice of invoices) {
    // If invoice has a job but client ID doesn't match job's client ID
    if (invoice.job && invoice.job.clientId && invoice.clientId !== invoice.job.clientId) {
      console.log(yellow(`⚠️ Invoice #${invoice.id} has client ID ${invoice.clientId} but job has client ID ${invoice.job.clientId}`));
      
      await prisma.invoice.update({
        where: { id: invoice.id },
        data: {
          clientId: invoice.job.clientId
        }
      });
      
      fixCount++;
    }
  }

  console.log(green(`✓ Fixed ${fixCount} invoice client IDs`));
}

fixDatabaseIntegrity()
  .catch(e => {
    console.error(e);
    process.exit(1);
  });
