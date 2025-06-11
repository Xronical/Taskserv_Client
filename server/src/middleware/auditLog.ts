import { Request, Response, NextFunction } from 'express';
import { AuditLogService } from '../services/auditLog.service';

export const auditLog = (action: string, resourceType?: string) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    // Store original json method
    const originalJson = res.json;
    
    // Override json method to capture response
    res.json = function(body: any) {
      // Log the audit entry after successful response
      if (res.statusCode >= 200 && res.statusCode < 400) {
        setImmediate(async () => {
          try {
            const companyId = req.user?.companyId || req.companyId;
            if (!companyId) {
              console.warn('No company ID found for audit log');
              return;
            }

            await AuditLogService.createSafe({
              action,
              userId: req.user?.id,
              companyId,
              resourceType,
              resourceId: extractResourceId(req, body),
              details: {
                method: req.method,
                url: req.originalUrl,
                params: req.params,
                query: sanitizeQuery(req.query),
                body: sanitizeRequestBody(req.body),
                responseStatus: res.statusCode,
                timestamp: new Date().toISOString()
              },
              ipAddress: getClientIP(req),
              userAgent: req.get('User-Agent')
            });
          } catch (error) {
            console.error('Failed to create audit log:', error);
          }
        });
      }
      
      // Call original json method
      return originalJson.call(this, body);
    };
    
    next();
  };
};

/**
 * Audit log for authentication events
 */
export const auditAuth = (action: string) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const originalJson = res.json;
    
    res.json = function(body: any) {
      setImmediate(async () => {
        try {
          let companyId = req.user?.companyId || req.companyId;
          let userId = req.user?.id;

          // For login events, try to extract from response body
          if (action === 'USER_LOGIN' && body?.data?.user) {
            companyId = body.data.user.companyId;
            userId = body.data.user.id;
          }

          if (companyId) {
            await AuditLogService.createSafe({
              action,
              userId,
              companyId,
              resourceType: 'Auth',
              details: {
                method: req.method,
                url: req.originalUrl,
                email: req.body.email || body?.data?.user?.email,
                success: res.statusCode >= 200 && res.statusCode < 400,
                responseStatus: res.statusCode,
                timestamp: new Date().toISOString()
              },
              ipAddress: getClientIP(req),
              userAgent: req.get('User-Agent')
            });
          }
        } catch (error) {
          console.error('Failed to create auth audit log:', error);
        }
      });
      
      return originalJson.call(this, body);
    };
    
    next();
  };
};

/**
 * Manual audit logging for complex operations
 */
export const createAuditLog = async (
  action: string,
  req: Request,
  resourceType?: string,
  resourceId?: number,
  additionalDetails?: Record<string, any>
) => {
  try {
    const companyId = req.user?.companyId || req.companyId;
    if (!companyId) {
      console.warn('No company ID found for manual audit log');
      return;
    }

    await AuditLogService.createSafe({
      action,
      userId: req.user?.id,
      companyId,
      resourceType,
      resourceId,
      details: {
        method: req.method,
        url: req.originalUrl,
        timestamp: new Date().toISOString(),
        ...additionalDetails
      },
      ipAddress: getClientIP(req),
      userAgent: req.get('User-Agent')
    });
  } catch (error) {
    console.error('Failed to create manual audit log:', error);
  }
};

function extractResourceId(req: Request, responseBody: any): number | undefined {
  // Try to get ID from params first
  if (req.params.id) {
    const id = parseInt(req.params.id);
    if (!isNaN(id)) return id;
  }
  
  // Try to get ID from response body
  if (responseBody?.data?.id) {
    return responseBody.data.id;
  }
  
  if (responseBody?.id) {
    return responseBody.id;
  }
  
  return undefined;
}

function sanitizeRequestBody(body: any): any {
  if (!body) return body;
  
  const sanitized = { ...body };
  
  // Remove sensitive fields
  const sensitiveFields = ['password', 'token', 'secret', 'apiKey', 'creditCard', 'ssn'];
  sensitiveFields.forEach(field => {
    if (sanitized[field]) {
      sanitized[field] = '[REDACTED]';
    }
  });
  
  return sanitized;
}

function sanitizeQuery(query: any): any {
  if (!query) return query;
  
  const sanitized = { ...query };
  
  // Remove sensitive query parameters
  const sensitiveParams = ['token', 'apiKey', 'secret'];
  sensitiveParams.forEach(param => {
    if (sanitized[param]) {
      sanitized[param] = '[REDACTED]';
    }
  });
  
  return sanitized;
}

function getClientIP(req: Request): string {
  return (
    req.ip ||
    req.headers['x-forwarded-for'] as string ||
    req.headers['x-real-ip'] as string ||
    req.connection.remoteAddress ||
    req.socket.remoteAddress ||
    'unknown'
  );
}
