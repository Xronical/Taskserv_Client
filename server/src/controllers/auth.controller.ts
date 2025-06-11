import { Request, Response } from 'express';
import { AuthService } from '../auth/auth.service';
import { z } from 'zod';

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(2),
  companyName: z.string().min(2),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export class AuthController {
  static async register(req: Request, res: Response) {
    try {
      console.log('Registration request received:', { 
        email: req.body.email, 
        name: req.body.name, 
        companyName: req.body.companyName 
      });
      
      const validatedData = registerSchema.parse(req.body);
      const { user, token } = await AuthService.register(validatedData);
      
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
    } catch (error) {
      console.error('Registration error in controller:', error);
      
      if (error instanceof z.ZodError) {
        return res.status(400).json({ errors: error.errors });
      }
      const message = error instanceof Error ? error.message : 'An error occurred during registration';
      res.status(400).json({ message });
    }
  }

  static async login(req: Request, res: Response) {
    try {
      const validatedData = loginSchema.parse(req.body);
      const { user, token } = await AuthService.login(validatedData);      res.json({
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
    } catch (error) {
      console.error('Login error:', error);
      
      if (error instanceof z.ZodError) {
        return res.status(400).json({ errors: error.errors });
      }
      
      const message = error instanceof Error ? error.message : 'An error occurred during login';
      res.status(401).json({ message });
    }
  }
}
