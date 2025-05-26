"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const prisma_1 = require("../config/prisma");
const bcrypt = __importStar(require("bcrypt"));
const jwt = __importStar(require("jsonwebtoken"));
class AuthService {
    static async register(data) {
        try {
            // Create company first
            const company = await this.prismaClient.company.create({
                data: {
                    name: data.companyName
                }
            });
            const hashedPassword = await bcrypt.hash(data.password, 10);
            const user = await this.prismaClient.user.create({
                data: {
                    email: data.email,
                    password: hashedPassword,
                    name: data.name,
                    companyId: company.id,
                    role: 'Admin'
                }
            });
            const token = jwt.sign({ userId: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET || 'default-secret', { expiresIn: '1d' });
            const { password: _ } = user, userData = __rest(user, ["password"]);
            return { user: userData, token };
        }
        catch (error) {
            if ((error === null || error === void 0 ? void 0 : error.code) === 'P2002') {
                throw new Error('Email already exists');
            }
            throw error;
        }
    }
    static async login(data) {
        const user = await this.prismaClient.user.findFirst({
            where: {
                email: data.email,
                isActive: true
            },
            include: {
                company: true
            }
        });
        if (!user) {
            throw new Error('Invalid credentials');
        }
        const isPasswordValid = await bcrypt.compare(data.password, user.password);
        if (!isPasswordValid) {
            throw new Error('Invalid credentials');
        }
        // Include role and companyId in the token
        const token = jwt.sign({
            userId: user.id,
            email: user.email,
            role: user.role,
            companyId: user.companyId
        }, process.env.JWT_SECRET || 'default-secret', { expiresIn: '1d' });
        const { password: _ } = user, userData = __rest(user, ["password"]);
        return { user: userData, token };
    }
}
exports.AuthService = AuthService;
AuthService.prismaClient = prisma_1.prisma;
