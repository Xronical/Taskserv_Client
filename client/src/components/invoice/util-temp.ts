import { api } from '../../utils/apiConfig';

interface CheckJobInvoiceParams {
  jobId: number;
  setHasInvoice: (hasInvoice: boolean) => void;
  setInvoiceId: (invoiceId: number | null) => void;
}

export const checkJobInvoice = async ({
  jobId,
  setHasInvoice,
  setInvoiceId,
}: CheckJobInvoiceParams): Promise<void> => {
  if (!jobId) return;
  
  try {
    const response = await api.get(`/invoices?jobId=${jobId}`);
    if (response.data && Array.isArray(response.data) && response.data.length > 0) {
      setHasInvoice(true);
      setInvoiceId(response.data[0].id);
    } else {
      setHasInvoice(false);
      setInvoiceId(null);
    }
  } catch (err) {
    console.error('Error checking job invoices:', err);
    setHasInvoice(false);
  }
};
