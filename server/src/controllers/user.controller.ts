import { Request, Response } from 'express';
import { z } from 'zod';
import { UserService } from '../services/user.service';
import { Role } from '@prisma/client';
import { RequestWithCompany } from '../types/custom';

const inviteUserSchema = z.object({
  email: z.string().email(),
  name: z.string().min(2),
  role: z.nativeEnum(Role),
});

export class UserController {
  static async listUsers(req: RequestWithCompany, res: Response) {
    try {
      // Only Admin users can list all users
      if (req.user?.role !== 'Admin') {
        return res.status(403).json({
          status: 'error',
          message: 'Only Admin users can access user management',
        });
      }

      const users = await UserService.findAll(req.companyId);
      res.json({
        status: 'success',
        data: users,
      });
    } catch (error) {
      console.error('Error listing users:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to list users',
      });
    }
  }

  static async inviteUser(req: RequestWithCompany, res: Response) {
    try {
      // Only Admin users can invite new users
      if (req.user?.role !== 'Admin') {
        return res.status(403).json({
          status: 'error',
          message: 'Only Admin users can invite new users',
        });
      }

      const validatedData = inviteUserSchema.parse(req.body);

      const result = await UserService.inviteUser({
        ...validatedData,
        companyId: req.companyId,
      });

      res.status(201).json({
        status: 'success',
        data: result.user,
        tempPassword: result.tempPassword, // In production, this should be sent via email instead
        message: 'User invited successfully',
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          status: 'error',
          message: 'Invalid input data',
          errors: error.errors,
        });
      }

      console.error('Error inviting user:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to invite user',
      });
    }
  }

  static async deactivateUser(req: RequestWithCompany, res: Response) {
    try {
      // Only Admin users can deactivate users
      if (req.user?.role !== 'Admin') {
        return res.status(403).json({
          status: 'error',
          message: 'Only Admin users can deactivate users',
        });
      }

      const userId = parseInt(req.params.id);
      if (userId === req.user?.id) {
        return res.status(400).json({
          status: 'error',
          message: 'Cannot deactivate your own account',
        });
      }

      const user = await UserService.deactivateUser(userId, req.companyId);
      res.json({
        status: 'success',
        data: user,
        message: 'User deactivated successfully',
      });
    } catch (error) {
      console.error('Error deactivating user:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to deactivate user',
      });
    }
  }
}
