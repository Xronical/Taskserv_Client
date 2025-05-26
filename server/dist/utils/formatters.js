"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatCurrency = formatCurrency;
exports.formatDate = formatDate;
exports.formatPhoneNumber = formatPhoneNumber;
exports.truncateString = truncateString;
/**
 * Format a number as currency with dollar sign
 */
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount);
}
/**
 * Format a date as a string
 */
function formatDate(date, format = 'MM/dd/yyyy') {
    const d = typeof date === 'string' ? new Date(date) : date;
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    // Replace format patterns
    return format
        .replace('yyyy', String(year))
        .replace('MM', month)
        .replace('dd', day);
}
/**
 * Format a phone number as (XXX) XXX-XXXX
 */
function formatPhoneNumber(phoneNumber) {
    // Strip all non-numeric characters
    const cleaned = phoneNumber.replace(/\D/g, '');
    // Check if the number has the correct length
    if (cleaned.length !== 10) {
        return phoneNumber; // Return original if not valid
    }
    // Format as (XXX) XXX-XXXX
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
}
/**
 * Truncate a string to a specific length and add ellipsis
 */
function truncateString(str, maxLength = 50) {
    if (str.length <= maxLength) {
        return str;
    }
    return str.slice(0, maxLength) + '...';
}
