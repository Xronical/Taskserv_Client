"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAdmin = exports.authorizeCompanyAccess = exports.authenticateUser = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const prisma_1 = require("../config/prisma");
const authenticateUser = async (req, res, next) => {
    var _a;
    try {
        const token = (_a = req.headers.authorization) === null || _a === void 0 ? void 0 : _a.split(' ')[1];
        console.log('Auth middleware - Request path:', req.path);
        console.log('Auth middleware - Token:', token ? 'Present' : 'Missing');
        console.log('Auth middleware - Auth header:', req.headers.authorization);
        if (!token) {
            res.status(401).json({
                status: 'error',
                message: 'Authentication required'
            });
            return;
        }
        let decoded;
        // Ensure we're using a consistent JWT secret
        const secretKey = process.env.JWT_SECRET || 'your-secret-key';
        console.log('Auth middleware - JWT Secret details:', {
            length: secretKey.length,
            preview: secretKey.substring(0, 5) + '...',
            isEmpty: !secretKey,
            isDevelopmentKey: secretKey === 'taskserv-secret-key-for-development'
        });
        console.log('Auth middleware - Verifying token:', {
            tokenFormat: token.length > 10 ? 'Valid format' : 'Invalid format',
            tokenSegments: token.split('.').length === 3 ? 'Valid segments' : 'Invalid segments'
        });
        try {
            // Try decoding the token first to see if it's properly formatted
            const tokenParts = token.split('.');
            if (tokenParts.length === 3) {
                try {
                    const payload = Buffer.from(tokenParts[1], 'base64').toString();
                    console.log('Auth middleware - Raw token payload preview:', payload.substring(0, 100));
                }
                catch (decodeErr) {
                    console.error('Auth middleware - Token decode error:', decodeErr);
                }
            }
            decoded = jsonwebtoken_1.default.verify(token, secretKey);
            console.log('Auth middleware - Token decoded successfully:', {
                userId: decoded.userId,
                companyId: decoded.companyId,
                role: decoded.role,
                exp: new Date(decoded.exp * 1000).toISOString()
            });
            if (Date.now() >= decoded.exp * 1000) {
                console.log('Auth middleware - Token expired');
                res.status(401).json({
                    status: 'error',
                    message: 'Token expired'
                });
                return;
            }
        }
        catch (jwtError) {
            console.error('Auth middleware - JWT verification error:', jwtError);
            res.status(401).json({
                status: 'error',
                message: 'Invalid token signature',
                details: jwtError instanceof Error ? jwtError.message : 'Unknown JWT error'
            });
            return;
        } // Check if we have the required user data in the token
        if (!decoded.userId || !decoded.companyId) {
            console.error('Auth middleware - Token missing required fields:', {
                hasUserId: !!decoded.userId,
                hasCompanyId: !!decoded.companyId
            });
            res.status(401).json({
                status: 'error',
                message: 'Invalid token format - missing required fields'
            });
            return;
        }
        const user = await prisma_1.prisma.user.findUnique({
            where: { id: decoded.userId },
            include: { company: true }
        });
        if (!user) {
            console.log('Auth middleware - User not found');
            res.status(401).json({
                status: 'error',
                message: 'User not found'
            });
            return;
        }
        // Validate that token companyId matches user's actual companyId
        if (decoded.companyId !== user.companyId) {
            console.error('Auth middleware - Company ID mismatch:', {
                tokenCompanyId: decoded.companyId,
                userCompanyId: user.companyId
            });
            res.status(401).json({
                status: 'error',
                message: 'Invalid company context'
            });
            return;
        }
        // Add user and company info to request object
        req.userId = decoded.userId;
        req.companyId = decoded.companyId;
        req.user = user;
        req.company = user.company;
        console.log('Auth middleware - Successfully authenticated request:', {
            userId: req.userId,
            companyId: req.companyId,
            path: req.path
        });
        next();
    }
    catch (error) {
        console.error('Auth middleware - Unexpected error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error',
            details: error instanceof Error ? error.message : 'Unknown error'
        });
    }
};
exports.authenticateUser = authenticateUser;
/**
 * Middleware to ensure user belongs to the requested company
 */
const authorizeCompanyAccess = async (req, res, next) => {
    var _a;
    try {
        if (!((_a = req.user) === null || _a === void 0 ? void 0 : _a.companyId)) {
            return res.status(403).json({
                status: 'error',
                message: 'Company context required'
            });
        }
        const requestedCompanyId = Number(req.params.companyId || req.query.companyId || req.body.companyId);
        if (requestedCompanyId && requestedCompanyId !== req.user.companyId) {
            return res.status(403).json({
                status: 'error',
                message: 'Access denied - invalid company'
            });
        }
        next();
    }
    catch (error) {
        console.error('Company authorization error:', error);
        return res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
};
exports.authorizeCompanyAccess = authorizeCompanyAccess;
/**
 * Middleware to verify admin role
 */
const requireAdmin = (req, res, next) => {
    if (!req.user || req.user.role !== 'Admin') {
        return res.status(403).json({
            status: 'error',
            message: 'Admin access required'
        });
    }
    next();
};
exports.requireAdmin = requireAdmin;
