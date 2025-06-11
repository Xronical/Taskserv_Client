import { PrismaClient } from '@prisma/client';
import { blue, green, red, yellow } from 'chalk';

const prisma = new PrismaClient();

async function fixInvoiceStatuses() {
  console.log(blue('\n🔄 Checking and fixing invoice statuses...\n'));

  try {
    // Get all invoices and their payments
    const invoices = await prisma.invoice.findMany({
      include: {
        payments: {
          where: {
            isDeleted: false,
            status: 'Completed'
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
      if (paidAmount >= invoice.total) {
        correctStatus = 'Paid';
      } else if (paidAmount > 0) {
        correctStatus = 'PartiallyPaid';
      }

      // Fix invoice if status is incorrect
      if (invoice.balance <= 0 && invoice.status !== 'Paid') {
        console.log(yellow(`⚠️ Invoice #${invoice.id} has zero/negative balance but status is ${invoice.status}`));
        await prisma.invoice.update({
          where: { id: invoice.id },
          data: {
            status: 'Paid',
            paidAt: new Date()
          }
        });
        fixCount++;
      } else if (invoice.status !== correctStatus) {
        console.log(yellow(`⚠️ Invoice #${invoice.id} has incorrect status ${invoice.status}, should be ${correctStatus}`));
        await prisma.invoice.update({
          where: { id: invoice.id },
          data: {
            status: correctStatus,
            paidAt: correctStatus === 'Paid' ? new Date() : undefined
          }
        });
        fixCount++;
      }

      // Fix balance if it doesn't match (total - paid amount)
      const correctBalance = Number((invoice.total - paidAmount).toFixed(2));
      if (Math.abs(invoice.balance - correctBalance) > 0.01) { // Using 0.01 to handle floating point precision
        console.log(yellow(`⚠️ Invoice #${invoice.id} has incorrect balance ${invoice.balance}, should be ${correctBalance}`));
        await prisma.invoice.update({
          where: { id: invoice.id },
          data: { balance: correctBalance }
        });
        fixCount++;
      }
    }

    if (fixCount > 0) {
      console.log(green(`\n✅ Fixed ${fixCount} invoice(s)!\n`));
    } else {
      console.log(green('\n✅ All invoices are in correct state!\n'));
    }
  } catch (error) {
    console.error(red('\n❌ Error fixing invoice statuses:'), error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

fixInvoiceStatuses()
  .catch(e => {
    console.error(e);
    process.exit(1);
  });
