import { Request, Response, NextFunction } from 'express';

export interface ExtendedResponse extends Response {
  successWithToast: (data: any, message?: string) => void;
  successWithoutToast: (data: any) => void;
  sendError: (status: number, message: string) => void;
}

export const responseHandler = (req: Request, res: Response, next: NextFunction) => {const extendedRes = res as ExtendedResponse;

  extendedRes.successWithToast = (data: any, message: string = 'Operation completed successfully') => {
    extendedRes.json({
      success: true,
      data,
      message,
      suppressToast: false
    });
  };

  extendedRes.successWithoutToast = (data: any) => {
    extendedRes.json({
      success: true,
      data,
      suppressToast: true
    });
  };

  extendedRes.sendError = (status: number, message: string) => {
    extendedRes.status(status).json({
      success: false,
      message
    });
  };

  next();
};
