import { Request, Response } from 'express';
import { BadRequestError } from './bad-request-error';

/**
 * Centralized error handler for API controllers
 */
export const handleError = (error: any, req: Request, res: Response) => {
  console.error('Error:', error);
  
  // Log the error stack for debugging
  if (error.stack) {
    console.error('Stack:', error.stack);
  }

  // Handle known error types
  if (error instanceof BadRequestError) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }

  // Handle Prisma errors
  if (error.code && error.code.startsWith('P')) {
    return res.status(400).json({
      success: false,
      message: 'Database operation failed',
      error: error.message
    });
  }

  // Default response for unhandled errors
  return res.status(500).json({
    success: false,
    message: 'An unexpected error occurred',
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : error.message
  });
};
