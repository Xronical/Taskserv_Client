"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = void 0;
const client_1 = require("@prisma/client");
const prismaClientOptions = {
    log: ['query', 'error', 'warn'],
    errorFormat: 'pretty',
    // Configure connection pooling for better performance
    __internal: {
        engine: {
            // Increase connection pool size for better concurrency
            connectionLimit: 20,
        }
    }
};
exports.prisma = global.prisma || new client_1.PrismaClient(prismaClientOptions);
if (process.env.NODE_ENV !== 'production') {
    global.prisma = exports.prisma;
}
