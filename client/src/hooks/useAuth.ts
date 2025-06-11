import { useState, useCallback, useEffect } from 'react';
import { api } from '../utils/apiConfig';
import { isTokenValid } from '../utils/jwt';

export enum Role {
  Admin = 'Admin',
  Dispatcher = 'Dispatcher',
  Technician = 'Technician'
}

interface User {
  id: number;
  email: string;
  name: string;
  companyId: number;
  role: Role;
  trackLocation: boolean;
  profileImageUrl?: string;
}

interface AuthResponse {
  user: User;
  token: string;
}

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(() => {
    const storedUser = localStorage.getItem('user');
    return storedUser ? JSON.parse(storedUser) : null;
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);  // Check token validity on mount
  useEffect(() => {
    const validateToken = () => {
      const token = localStorage.getItem('token');
      const storedUser = localStorage.getItem('user');
      
      console.log('🔍 useAuth - validateToken called');
      console.log('🔍 useAuth - token:', token ? 'exists' : 'missing');
      console.log('🔍 useAuth - storedUser:', storedUser);
      console.log('🔍 useAuth - current user state:', user);
      
      if (!token) {
        setIsAuthenticated(false);
        setLoading(false);
        return;
      }

      if (!isTokenValid(token)) {
        // Token is invalid or expired
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
        setIsAuthenticated(false);
      } else {
        setIsAuthenticated(true);
      }
      
      setLoading(false);
    };

    validateToken();
  }, []);
  const login = useCallback(async (email: string, password: string) => {
    try {
      setLoading(true);
      setError(null);
      
      const { data } = await api.post<AuthResponse>('/auth/login', {
        email,
        password,
      });

      // Validate JWT format
      const token = data.token;
      if (token.split('.').length !== 3) {
        throw new Error('Invalid token format received from server');
      }
      
      // Verify token contains required fields
      try {
        const tokenData = JSON.parse(atob(token.split('.')[1]));
        if (!tokenData.userId || !tokenData.companyId) {
          throw new Error('Token missing required fields (userId or companyId)');
        }
        console.log('Login successful - Token payload:', {
          userId: tokenData.userId,
          companyId: tokenData.companyId,
          exp: new Date(tokenData.exp * 1000).toISOString()
        });
      } catch (e) {
        console.error('Failed to verify token contents:', e);
        throw new Error('Invalid token data format');
      }

      // Store token and user data
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setUser(data.user);
      setIsAuthenticated(true);
      
      return data;
    } catch (err: any) {
      const errorMessage = err?.response?.data?.message || 'Failed to login';
      setError(errorMessage);
      console.error('Login error:', errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);
  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setIsAuthenticated(false);
    console.log('User logged out');
  }, []);
  const register = useCallback(async (
    email: string,
    password: string,
    name: string,
    companyName: string
  ) => {
    try {
      setLoading(true);
      setError(null);
      
      const { data } = await api.post<AuthResponse>('/auth/register', {
        email,
        password,
        name,
        companyName,
      });
      
      // Validate JWT format
      const token = data.token;
      if (token.split('.').length !== 3) {
        throw new Error('Invalid token format received from server');
      }

      // Store token and user data
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setUser(data.user);
      setIsAuthenticated(true);
      
      return data;
    } catch (err: any) {
      console.error('Registration error:', err);
      const errorMessage = err?.response?.data?.message || 'Failed to register';
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);  // Update user in local state and localStorage
  const updateUser = useCallback((updatedUserData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...updatedUserData };
      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));
      console.log('User context updated:', updatedUser);
    }
  }, [user]);

  return {
    user,
    loading,
    error,
    login,
    logout,
    register,
    updateUser,
    isAuthenticated
  };
};
