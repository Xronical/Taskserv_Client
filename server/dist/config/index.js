"use strict";
// Configuration for the application
Object.defineProperty(exports, "__esModule", { value: true });
exports.config = void 0;
exports.config = {
    // Node environment
    env: process.env.NODE_ENV || 'development',
    // Server port
    port: parseInt(process.env.PORT || '3000', 10),
    // JWT settings
    jwt: {
        secret: process.env.JWT_SECRET || 'your-jwt-secret',
        expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    },
    // Email settings
    email: {
        host: process.env.EMAIL_HOST || 'smtp.example.com',
        port: parseInt(process.env.EMAIL_PORT || '587', 10),
        secure: process.env.EMAIL_SECURE === 'true',
        user: process.env.EMAIL_USER || 'user@example.com',
        password: process.env.EMAIL_PASSWORD || 'password',
        defaultFrom: process.env.EMAIL_FROM || 'TaskServ CRM <noreply@taskserv.com>',
    },
    // Upload settings
    upload: {
        maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760', 10), // 10MB
        allowedFileTypes: (process.env.ALLOWED_FILE_TYPES || 'image/jpeg,image/png,image/gif,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document').split(','),
    },
    // Database
    database: {
        url: process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5432/taskserv?schema=public',
    }
};
