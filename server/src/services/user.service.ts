import { prisma } from '../config/prisma';
import { Role, User } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

export class UserService {  static async findAll(companyId: number) {
    return prisma.user.findMany({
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

  static async inviteUser(data: {
    email: string;
    name: string;
    role: Role;
    companyId: number;
  }) {
    // Generate a temporary password
    const tempPassword = crypto.randomBytes(16).toString('hex');
    const hashedPassword = await bcrypt.hash(tempPassword, 12);

    const user = await prisma.user.create({
      data: {
        ...data,
        password: hashedPassword,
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
    });

    // TODO: Send invitation email with temporary password
    // This would typically be handled by an email service

    return {
      user,
      tempPassword, // In production, this should only be sent via email
    };
  }  static async findById(id: number, companyId: number) {
    return prisma.user.findFirst({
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
      } as any,
    });
  }  static async deactivateUser(id: number, companyId: number) {
    return prisma.user.update({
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

  static async activateUser(id: number, companyId: number) {
    return prisma.user.update({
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
  static async updateUser(id: number, companyId: number, data: any) {
    // Extract safe fields to update
    const {
      name,
      email,
      role,
      phone,
      phoneCountryCode,
      address,
      city,
      state,
      zipCode,
      assignToJobs,
      userType,
      trackLocation,
      isPublic,
      laborCostPerHour,
      jobTypes,
      skills,
      callMasking,
      twoFactorAuth,
      scheduleColor,
      notes,
      additionalPhoneNumbers,
      // We don't update password here, that would be a separate endpoint
    } = data;

    // Prepare update data
    const updateData: any = {};
    
    // Only include fields that are provided
    if (name !== undefined) updateData.name = name;
    if (email !== undefined) updateData.email = email;
    if (role !== undefined) updateData.role = role;
    if (scheduleColor !== undefined) updateData.scheduleColor = scheduleColor;
    
    // New profile fields
    if (phone !== undefined) updateData.phone = phone;
    if (phoneCountryCode !== undefined) updateData.phoneCountryCode = phoneCountryCode;
    if (address !== undefined) updateData.address = address;
    if (city !== undefined) updateData.city = city;
    if (state !== undefined) updateData.state = state;
    if (zipCode !== undefined) updateData.zipCode = zipCode;
    if (assignToJobs !== undefined) updateData.assignToJobs = assignToJobs;
    if (userType !== undefined) updateData.userType = userType;
    if (trackLocation !== undefined) updateData.trackLocation = trackLocation;
    if (isPublic !== undefined) updateData.isPublic = isPublic;
    if (laborCostPerHour !== undefined) updateData.laborCostPerHour = laborCostPerHour;
    if (jobTypes !== undefined) updateData.jobTypes = jobTypes;
    if (skills !== undefined) updateData.skills = skills;
    if (callMasking !== undefined) updateData.callMasking = callMasking;
    if (twoFactorAuth !== undefined) updateData.twoFactorAuth = twoFactorAuth;
    if (notes !== undefined) updateData.notes = notes;
    if (additionalPhoneNumbers !== undefined) updateData.additionalPhoneNumbers = additionalPhoneNumbers;    return prisma.user.update({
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
      } as any,
    });
  }
}
