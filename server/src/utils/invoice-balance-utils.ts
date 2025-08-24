/**
 * Utility functions for calculating invoice balances and statuses consistently
 */

/**
 * Calculate the actual balance due and real status for an invoice based on payment data
 * @param invoice - The invoice object with payment data
 * @returns Object with calculated balance and status
 */
export function calculateInvoiceBalanceAndStatus(invoice: any) {
  if (!invoice) return { balance: 0, status: 'Draft' };
  
  // Calculate total paid amount from completed payments
  let paidAmount = 0;
  if (invoice.payments && invoice.payments.length > 0) {
    paidAmount = invoice.payments.reduce((sum: number, payment: any) => {
      if (payment.status === 'Completed' && !payment.isDeleted) {
        return sum + Number(payment.amount) + (Number(payment.tip) || 0);
      }
      return sum;
    }, 0);
  }
  
  // Also consider job payments if the invoice has a linked job
  if (invoice.job?.payments && invoice.job.payments.length > 0) {
    const jobPayments = invoice.job.payments.reduce((sum: number, payment: any) => {
      if (payment.status === 'Completed' && !payment.isDeleted) {
        return sum + Number(payment.amount) + (Number(payment.tip) || 0);
      }
      return sum;
    }, 0);
    
    paidAmount += jobPayments;
  }

  // Calculate correct balance
  const total = Number(invoice.total) || 0;
  const calculatedBalance = Math.max(0, total - paidAmount);
  
  // Determine correct status
  let calculatedStatus = invoice.status;
  
  if (calculatedBalance === 0 && invoice.status !== 'Cancelled') {
    calculatedStatus = 'Paid';
  } else if (calculatedBalance > 0 && invoice.status === 'Paid') {
    calculatedStatus = 'Pending';
  }

  return {
    balance: calculatedBalance,
    status: calculatedStatus,
    paidAmount
  };
}
