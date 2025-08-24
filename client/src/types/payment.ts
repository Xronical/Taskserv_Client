export enum PaymentMethod {
  Card = 'Card',
  ACH = 'ACH',
  Cash = 'Cash',
  Check = 'Check',
  TaskServPay = 'TaskServPay'
}

export enum PaymentStatus {
  Pending = 'Pending',
  Completed = 'Completed',
  Failed = 'Failed',
  Refunded = 'Refunded',
  Voided = 'Voided',
}

export interface Payment {
  id: number;
  amount: number;
  paymentMethod: PaymentMethod;
  status: PaymentStatus;
  tip?: number;
  createdAt: string;
  jobId?: number;
  clientId: number;
  companyId?: number;
  collectedById?: number;
}

export interface CreatePaymentDTO {
  amount: number;
  paymentMethod: PaymentMethod;
  status?: PaymentStatus;
  tip?: number;
  jobId?: number;
  clientId: number;
  description?: string;
  emailReceipt?: boolean;
}
