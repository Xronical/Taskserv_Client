"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.responseHandler = void 0;
const responseHandler = (req, res, next) => {
    const extendedRes = res;
    extendedRes.successWithToast = (data, message = 'Operation completed successfully') => {
        extendedRes.json({
            success: true,
            data,
            message,
            suppressToast: false
        });
    };
    extendedRes.successWithoutToast = (data) => {
        extendedRes.json({
            success: true,
            data,
            suppressToast: true
        });
    };
    extendedRes.sendError = (status, message) => {
        extendedRes.status(status).json({
            success: false,
            message
        });
    };
    next();
};
exports.responseHandler = responseHandler;
