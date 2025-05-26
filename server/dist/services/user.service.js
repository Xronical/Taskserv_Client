"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserService = void 0;
const prisma_1 = require("../config/prisma");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const crypto_1 = __importDefault(require("crypto"));
class UserService {
    static async findAll(companyId) {
        return prisma_1.prisma.user.findMany({
            where: {
                companyId,
                isActive: true,
            },
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                isActive: true,
                createdAt: true,
                updatedAt: true,
                companyId: true,
                // Exclude password
            },
            orderBy: {
                createdAt: 'desc',
            },
        });
    }
    static async inviteUser(data) {
        // Generate a temporary password
        const tempPassword = crypto_1.default.randomBytes(16).toString('hex');
        const hashedPassword = await bcryptjs_1.default.hash(tempPassword, 12);
        const user = await prisma_1.prisma.user.create({
            data: Object.assign(Object.assign({}, data), { password: hashedPassword }),
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                isActive: true,
                createdAt: true,
                updatedAt: true,
                companyId: true,
                // Exclude password
            },
        });
        // TODO: Send invitation email with temporary password
        // This would typically be handled by an email service
        return {
            user,
            tempPassword, // In production, this should only be sent via email
        };
    }
    static async findById(id, companyId) {
        return prisma_1.prisma.user.findFirst({
            where: {
                id,
                companyId,
                isActive: true,
            },
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                isActive: true,
                createdAt: true,
                updatedAt: true,
                companyId: true,
            },
        });
    }
    static async deactivateUser(id, companyId) {
        return prisma_1.prisma.user.update({
            where: {
                id,
            },
            data: {
                isActive: false,
            },
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                isActive: true,
                createdAt: true,
                updatedAt: true,
                companyId: true,
            },
        });
    }
}
exports.UserService = UserService;
