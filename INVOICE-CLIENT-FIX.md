# Invoice Client Fix Guide

## Overview

This guide addresses the issue where invoices may appear incorrectly when viewing them for different clients. This problem occurs due to data integrity issues where invoices might be associated with the wrong client, or there's a mismatch between invoice client IDs and job client IDs.

## Problem Description

The "Failed to load invoice" or "Incorrect invoice" error happens when:

1. An invoice is created from a job, but the client relationship is not properly maintained
2. Data integrity issues cause invoices to be associated with the wrong client
3. The client ID in the invoice doesn't match the client ID in the related job

## How to Fix

### 1. Run the Data Integrity Scripts

The fastest way to fix invoice-client relationship issues is to run the automated scripts:

```bash
# Run from the server directory
npm run fix:invoices
npm run fix:integrity
```

These scripts will:
- Check for and fix mismatches between invoice client IDs and job client IDs
- Recalculate invoice totals and balances
- Fix invoice statuses based on payment data
- Ensure job totals are correctly calculated

### 2. Start Server with Integrity Checks

To prevent these issues in the future, start the server with automatic integrity checks:

```bash
# Run from the server directory
npm run start:safe
```

This command will:
1. Run the integrity check scripts
2. Fix any data issues that are found
3. Start the server with corrected data

### 3. Check for Manual Data Issues

If you're still experiencing problems, you may need to check for specific data issues:

1. Go to the Invoices page and look for any invoices marked with errors
2. Verify that each invoice is associated with the correct client
3. Check that jobs have the correct client associations

## Prevention Measures

To prevent these issues from happening again:

1. Always use the `start:safe` script to start the server with integrity checks
2. Regularly run the data integrity scripts as part of maintenance
3. When creating invoices from jobs, ensure the client information is correct
4. If you notice incorrect client associations, run the fix scripts immediately

## Technical Details

The fix addresses these specific issues:

1. Server-side validation now checks that invoice client IDs match job client IDs
2. Client-side error handling is improved to show more detailed error messages
3. Data integrity scripts can automatically fix mismatched relationships
4. Enhanced logging helps identify and troubleshoot client relationship issues

If you continue to experience problems after following these steps, please contact support.
