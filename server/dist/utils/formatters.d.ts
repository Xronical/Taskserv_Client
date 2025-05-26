/**
 * Format a number as currency with dollar sign
 */
export declare function formatCurrency(amount: number): string;
/**
 * Format a date as a string
 */
export declare function formatDate(date: Date | string, format?: string): string;
/**
 * Format a phone number as (XXX) XXX-XXXX
 */
export declare function formatPhoneNumber(phoneNumber: string): string;
/**
 * Truncate a string to a specific length and add ellipsis
 */
export declare function truncateString(str: string, maxLength?: number): string;
