import React, { useEffect, useState } from 'react';
import { Route, RouteProps, useHistory } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Layout } from './Layout';
import { isTokenValid, decodeToken } from '../utils/jwt';

interface ProtectedRouteProps extends Omit<RouteProps, 'component'> {
  component: React.ComponentType<any>;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  component: Component,
  ...routeProps
}) => {
  const { isAuthenticated, loading } = useAuth();
  const history = useHistory();
  const [tokenChecked, setTokenChecked] = useState(false);
  
  useEffect(() => {
    const token = localStorage.getItem('token');
    
    if (!token) {
      // No JWT token found, redirect to login
      console.log('ProtectedRoute - No token found, redirecting to login');
      history.push('/login');
      return;
    }

    try {
      // Validate token
      if (!isTokenValid(token)) {
        console.log('ProtectedRoute - Invalid or expired token, redirecting to login');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        history.push('/login?expired=true');
        return;
      }
      
      // If token is valid, decode it and log info
      const decoded = decodeToken(token);
      console.log('ProtectedRoute - Valid token details:', {
        userId: decoded?.userId,
        companyId: decoded?.companyId,
        exp: decoded?.exp ? new Date(decoded.exp * 1000) : 'unknown'
      });
      
      setTokenChecked(true);
    } catch (error) {
      console.error('ProtectedRoute - Error validating token:', error);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      history.push('/login?error=validation');
    }
  }, [history]);

  // Show loading spinner if we're checking authentication or the token
  if (loading || !tokenChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return isAuthenticated ? (
    <Route 
      {...routeProps} 
      render={props => (
        <Layout>
          <Component {...props} />
        </Layout>
      )} 
    />
  ) : null;
};
