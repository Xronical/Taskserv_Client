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
                scheduleColor: true,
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
                scheduleColor: true,
                phone: true,
                phoneCountryCode: true,
                address: true,
                city: true,
                state: true,
                zipCode: true,
                assignToJobs: true,
                userType: true,
                trackLocation: true,
                isPublic: true,
                laborCostPerHour: true,
                jobTypes: true,
                skills: true,
                callMasking: true,
                twoFactorAuth: true,
                notes: true,
                additionalPhoneNumbers: true,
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
                scheduleColor: true,
                createdAt: true,
                updatedAt: true,
                companyId: true,
            },
        });
    }
    static async activateUser(id, companyId) {
        return prisma_1.prisma.user.update({
            where: {
                id,
            },
            data: {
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
    static async updateUser(id, companyId, data) {
        // Extract safe fields to update
        const { name, email, role, phone, phoneCountryCode, address, city, state, zipCode, assignToJobs, userType, trackLocation, isPublic, laborCostPerHour, jobTypes, skills, callMasking, twoFactorAuth, scheduleColor, notes, additionalPhoneNumbers,
        // We don't update password here, that would be a separate endpoint
         } = data;
        // Prepare update data
        const updateData = {};
        // Only include fields that are provided
        if (name !== undefined)
            updateData.name = name;
        if (email !== undefined)
            updateData.email = email;
        if (role !== undefined)
            updateData.role = role;
        if (scheduleColor !== undefined)
            updateData.scheduleColor = scheduleColor;
        // New profile fields
        if (phone !== undefined)
            updateData.phone = phone;
        if (phoneCountryCode !== undefined)
            updateData.phoneCountryCode = phoneCountryCode;
        if (address !== undefined)
            updateData.address = address;
        if (city !== undefined)
            updateData.city = city;
        if (state !== undefined)
            updateData.state = state;
        if (zipCode !== undefined)
            updateData.zipCode = zipCode;
        if (assignToJobs !== undefined)
            updateData.assignToJobs = assignToJobs;
        if (userType !== undefined)
            updateData.userType = userType;
        if (trackLocation !== undefined)
            updateData.trackLocation = trackLocation;
        if (isPublic !== undefined)
            updateData.isPublic = isPublic;
        if (laborCostPerHour !== undefined)
            updateData.laborCostPerHour = laborCostPerHour;
        if (jobTypes !== undefined)
            updateData.jobTypes = jobTypes;
        if (skills !== undefined)
            updateData.skills = skills;
        if (callMasking !== undefined)
            updateData.callMasking = callMasking;
        if (twoFactorAuth !== undefined)
            updateData.twoFactorAuth = twoFactorAuth;
        if (notes !== undefined)
            updateData.notes = notes;
        if (additionalPhoneNumbers !== undefined)
            updateData.additionalPhoneNumbers = additionalPhoneNumbers;
        return prisma_1.prisma.user.update({
            where: {
                id,
            },
            data: updateData,
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                isActive: true,
                scheduleColor: true,
                phone: true,
                phoneCountryCode: true,
                address: true,
                city: true,
                state: true,
                zipCode: true,
                assignToJobs: true,
                userType: true,
                trackLocation: true,
                isPublic: true,
                laborCostPerHour: true,
                jobTypes: true,
                skills: true,
                callMasking: true,
                twoFactorAuth: true,
                notes: true,
                additionalPhoneNumbers: true,
                createdAt: true,
                updatedAt: true,
                companyId: true,
            },
        });
    }
}
exports.UserService = UserService;
