// Script to fix invoice balances and statuses based on payment data
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fixInvoiceBalances() {
  console.log('Starting invoice balance and status fix process...');

  try {
    // Get all invoices with their payments
    const invoices = await prisma.invoice.findMany({
      include: {
        payments: true
      }
    });

    console.log(`Found ${invoices.length} invoices to process`);
    
    let updatedCount = 0;
    let errorCount = 0;

    // Process each invoice
    for (const invoice of invoices) {
      try {        // Calculate total paid amount from completed payments
        let paidAmount = 0;
        if (invoice.payments && invoice.payments.length > 0) {
          paidAmount = invoice.payments.reduce((sum, payment) => {
            if (payment.status === 'Completed') {
              return sum + Number(payment.amount) + (Number(payment.tip) || 0);
            }
            return sum;
          }, 0);
        }
        
        // Fetch job payments if this invoice is associated with a job
        if (invoice.jobId) {
          try {
            const jobPayments = await prisma.payment.findMany({
              where: {
                jobId: invoice.jobId,
                status: 'Completed'
              }
            });
            
            if (jobPayments.length > 0) {
              const jobPaidAmount = jobPayments.reduce((sum, payment) => {
                return sum + Number(payment.amount) + (Number(payment.tip) || 0);
              }, 0);
              
              paidAmount += jobPaidAmount;
              console.log(`Including job payments for invoice #${invoice.invoiceNumber}, job #${invoice.jobId}: ${jobPaidAmount}`);
            }
          } catch (err) {
            console.error(`Error fetching job payments for invoice #${invoice.invoiceNumber}, job ID ${invoice.jobId}:`, err);
          }
        }

        // Calculate correct balance
        const total = Number(invoice.total) || 0;
        const correctBalance = Math.max(0, total - paidAmount);
        
        // Determine correct status
        let correctStatus = invoice.status;
        
        if (correctBalance === 0 && invoice.status !== 'Cancelled') {
          correctStatus = 'Paid';
        } else if (correctBalance > 0 && invoice.status === 'Paid') {
          correctStatus = 'Pending';
        }

        // Check if we need to update
        const needsUpdate = 
          invoice.balance !== correctBalance || 
          invoice.status !== correctStatus;

        if (needsUpdate) {
          // Update the invoice
          await prisma.invoice.update({
            where: { id: invoice.id },
            data: {
              balance: correctBalance,
              status: correctStatus
            }
          });

          console.log(`Updated invoice #${invoice.invoiceNumber}: 
            - Balance: ${invoice.balance} → ${correctBalance}
            - Status: ${invoice.status} → ${correctStatus}`);
          
          updatedCount++;
        }
      } catch (err) {
        console.error(`Error processing invoice #${invoice.invoiceNumber} (ID: ${invoice.id}):`, err);
        errorCount++;
      }
    }

    console.log('\nFix invoice balances summary:');
    console.log(`- Total invoices processed: ${invoices.length}`);
    console.log(`- Invoices updated: ${updatedCount}`);
    console.log(`- Errors encountered: ${errorCount}`);
    
  } catch (err) {
    console.error('Failed to fix invoice balances:', err);
  } finally {
    await prisma.$disconnect();
  }
}

// Execute the function
fixInvoiceBalances()
  .then(() => console.log('Invoice balance fix process completed!'))
  .catch(err => console.error('Fatal error:', err));