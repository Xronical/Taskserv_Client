export const formatPhoneNumber = (value: string): string => {
  if (!value) return value;
  
  // Remove all non-digit characters
  const digits = value.replace(/\D/g, '');
  
  // Format the phone number based on length
  if (digits.length <= 3) {
    return digits;
  } else if (digits.length <= 6) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  } else if (digits.length <= 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  } else {
    // Handle numbers with extension or country code
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
  }
};

/**
 * Format a number as currency with dollar sign
 */
export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

/**
 * Format a date as a string
 */
export const formatDate = (date: Date | string, format: string = 'MM/dd/yyyy'): string => {
  if (!date) return '';
  
  const d = typeof date === 'string' ? new Date(date) : date;
  
  // Check if the date is valid
  if (isNaN(d.getTime())) {
    return 'Invalid Date';
  }
  
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  
  // Replace format patterns
  return format
    .replace('yyyy', String(year))
    .replace('MM', month)
    .replace('dd', day);
};

export const validateEmail = (email: string): boolean => {
  if (!email) return true; // Empty email is valid (not required)
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePhoneNumber = (phone: string): boolean => {
  if (!phone) return true; // Empty phone is valid (not required)
  // Remove all non-digit characters and check length
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10;
};

/**
 * Format job status for display with proper spacing
 */
export const formatJobStatus = (status: string): string => {
  if (!status) return status;
  
  // Convert camelCase to spaced format
  // InProgress -> In Progress
  // WaitingOnParts -> Waiting On Parts  
  // AwaitingApproval -> Awaiting Approval
  return status.replace(/([A-Z])/g, ' $1').trim();
};
