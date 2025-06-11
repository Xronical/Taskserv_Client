"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserController = void 0;
const zod_1 = require("zod");
const user_service_1 = require("../services/user.service");
const client_1 = require("@prisma/client");
const inviteUserSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    name: zod_1.z.string().min(2),
    role: zod_1.z.nativeEnum(client_1.Role),
});
class UserController {
    static async listUsers(req, res) {
        var _a;
        try {
            // Only Admin users can list all users
            if (((_a = req.user) === null || _a === void 0 ? void 0 : _a.role) !== 'Admin') {
                return res.status(403).json({
                    status: 'error',
                    message: 'Only Admin users can access user management',
                });
            }
            const users = await user_service_1.UserService.findAll(req.companyId);
            res.json({
                status: 'success',
                data: users,
            });
        }
        catch (error) {
            console.error('Error listing users:', error);
            res.status(500).json({
                status: 'error',
                message: 'Failed to list users',
            });
        }
    }
    static async inviteUser(req, res) {
        var _a;
        try {
            // Only Admin users can invite new users
            if (((_a = req.user) === null || _a === void 0 ? void 0 : _a.role) !== 'Admin') {
                return res.status(403).json({
                    status: 'error',
                    message: 'Only Admin users can invite new users',
                });
            }
            const validatedData = inviteUserSchema.parse(req.body);
            const result = await user_service_1.UserService.inviteUser(Object.assign(Object.assign({}, validatedData), { companyId: req.companyId }));
            res.status(201).json({
                status: 'success',
                data: result.user,
                tempPassword: result.tempPassword, // In production, this should be sent via email instead
                message: 'User invited successfully',
            });
        }
        catch (error) {
            if (error instanceof zod_1.z.ZodError) {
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
    static async deactivateUser(req, res) {
        var _a, _b;
        try {
            // Only Admin users can deactivate users
            if (((_a = req.user) === null || _a === void 0 ? void 0 : _a.role) !== 'Admin') {
                return res.status(403).json({
                    status: 'error',
                    message: 'Only Admin users can deactivate users',
                });
            }
            const userId = parseInt(req.params.id);
            if (userId === ((_b = req.user) === null || _b === void 0 ? void 0 : _b.id)) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Cannot deactivate your own account',
                });
            }
            const user = await user_service_1.UserService.deactivateUser(userId, req.companyId);
            res.json({
                status: 'success',
                data: user,
                message: 'User deactivated successfully',
            });
        }
        catch (error) {
            console.error('Error deactivating user:', error);
            res.status(500).json({
                status: 'error',
                message: 'Failed to deactivate user',
            });
        }
    }
    static async getUserById(req, res) {
        var _a, _b;
        try {
            const userId = parseInt(req.params.id);
            // Allow access if the user is an admin or is accessing their own profile
            if (((_a = req.user) === null || _a === void 0 ? void 0 : _a.role) !== 'Admin' && ((_b = req.user) === null || _b === void 0 ? void 0 : _b.id) !== userId) {
                return res.status(403).json({
                    status: 'error',
                    message: 'You do not have permission to view this user profile',
                });
            }
            const user = await user_service_1.UserService.findById(userId, req.companyId);
            if (!user) {
                return res.status(404).json({
                    status: 'error',
                    message: 'User not found',
                });
            }
            res.json({
                status: 'success',
                data: user,
            });
        }
        catch (error) {
            console.error('Error fetching user:', error);
            res.status(500).json({
                status: 'error',
                message: 'Failed to fetch user',
            });
        }
    }
    static async updateUser(req, res) {
        var _a, _b, _c;
        try {
            const userId = parseInt(req.params.id);
            // Allow access if the user is an admin or is updating their own profile
            if (((_a = req.user) === null || _a === void 0 ? void 0 : _a.role) !== 'Admin' && ((_b = req.user) === null || _b === void 0 ? void 0 : _b.id) !== userId) {
                return res.status(403).json({
                    status: 'error',
                    message: 'You do not have permission to update this user profile',
                });
            }
            // If updating role and not an admin, block the request
            if (req.body.role && ((_c = req.user) === null || _c === void 0 ? void 0 : _c.role) !== 'Admin') {
                return res.status(403).json({
                    status: 'error',
                    message: 'Only administrators can change user roles',
                });
            }
            const updatedUser = await user_service_1.UserService.updateUser(userId, req.companyId, req.body);
            res.json({
                status: 'success',
                data: updatedUser,
                message: 'User updated successfully',
            });
        }
        catch (error) {
            console.error('Error updating user:', error);
            res.status(500).json({
                status: 'error',
                message: 'Failed to update user',
            });
        }
    }
    static async toggleUserStatus(req, res) {
        var _a, _b;
        try {
            // Only Admin users can toggle user status
            if (((_a = req.user) === null || _a === void 0 ? void 0 : _a.role) !== 'Admin') {
                return res.status(403).json({
                    status: 'error',
                    message: 'Only Admin users can activate or deactivate users',
                });
            }
            const userId = parseInt(req.params.id);
            const activate = req.body.active === true;
            if (userId === ((_b = req.user) === null || _b === void 0 ? void 0 : _b.id)) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Cannot modify your own account status',
                });
            }
            let user;
            if (activate) {
                // This would need to be implemented in UserService
                user = await user_service_1.UserService.activateUser(userId, req.companyId);
            }
            else {
                user = await user_service_1.UserService.deactivateUser(userId, req.companyId);
            }
            res.json({
                status: 'success',
                data: user,
                message: `User ${activate ? 'activated' : 'deactivated'} successfully`,
            });
        }
        catch (error) {
            console.error('Error toggling user status:', error);
            res.status(500).json({
                status: 'error',
                message: 'Failed to update user status',
            });
        }
    }
}
exports.UserController = UserController;
