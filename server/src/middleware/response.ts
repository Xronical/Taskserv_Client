import { Request, Response, NextFunction } from 'express';

/**
 * Middleware to standardize API responses and handle toast notifications
 */
export const standardizeResponse = (req: Request, res: Response, next: NextFunction) => {
  // Store the original res.json function
  const originalJson = res.json;

  // Override res.json to standardize the response format
  res.json = function(body: any) {
    // Check if client wants to suppress toast
    const suppressToast = req.headers['x-suppress-toast'] === 'true';
    const customMessage = req.headers['x-success-message'] as string;

    // If it's a success response (2xx status)
    if (res.statusCode >= 200 && res.statusCode < 300) {
      // Set response headers based on client preferences
      res.setHeader('X-Show-Toast', suppressToast ? 'false' : 'true');
      
      // Structure the response
      const response = {
        success: true,
        data: body,
        message: customMessage || 'Operation completed successfully'
      };

      return originalJson.call(this, response);
    }

    // For error responses, maintain original format
    return originalJson.call(this, body);
  };

  next();
};
