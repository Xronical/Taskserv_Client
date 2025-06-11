"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthController = void 0;
const auth_service_1 = require("../auth/auth.service");
const zod_1 = require("zod");
const registerSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(6),
    name: zod_1.z.string().min(2),
    companyName: zod_1.z.string().min(2),
});
const loginSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string(),
});
class AuthController {
    static async register(req, res) {
        try {
            console.log('Registration request received:', {
                email: req.body.email,
                name: req.body.name,
                companyName: req.body.companyName
            });
            const validatedData = registerSchema.parse(req.body);
            const { user, token } = await auth_service_1.AuthService.register(validatedData);
            console.log('Registration successful for user:', user.id);
            res.status(201).json({
                user: {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    companyId: user.companyId,
                    role: user.role, // Include role in register response for consistency
                    trackLocation: user.trackLocation, // Include trackLocation field
                },
                token,
            });
        }
        catch (error) {
            console.error('Registration error in controller:', error);
            if (error instanceof zod_1.z.ZodError) {
                return res.status(400).json({ errors: error.errors });
            }
            const message = error instanceof Error ? error.message : 'An error occurred during registration';
            res.status(400).json({ message });
        }
    }
    static async login(req, res) {
        try {
            const validatedData = loginSchema.parse(req.body);
            const { user, token } = await auth_service_1.AuthService.login(validatedData);
            res.json({
                user: {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    companyId: user.companyId,
                    role: user.role, // Include role in login response
                    trackLocation: user.trackLocation, // Include trackLocation field
                },
                token,
            });
        }
        catch (error) {
            console.error('Login error:', error);
            if (error instanceof zod_1.z.ZodError) {
                return res.status(400).json({ errors: error.errors });
            }
            const message = error instanceof Error ? error.message : 'An error occurred during login';
            res.status(401).json({ message });
        }
    }
}
exports.AuthController = AuthController;
