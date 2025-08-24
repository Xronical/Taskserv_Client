// JWT Token utility functions
export interface DecodedToken {
  exp?: number;
  iat?: number;
  sub?: string;
  userId?: number;
  companyId?: number;
  email?: string;
  [key: string]: any;
}

/**
 * Decodes a JWT token
 * @param token The JWT token to decode
 * @returns The decoded token payload
 */
export const decodeToken = (token: string): DecodedToken | null => {
  try {
    if (!token || token.split('.').length !== 3) {
      return null;
    }
    
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      window.atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );

    return JSON.parse(jsonPayload);
  } catch (error) {
    console.error('Error decoding token:', error);
    return null;
  }
};

/**
 * Checks if a JWT token is expired
 * @param token The JWT token to check
 * @returns boolean indicating if the token is expired
 */
export const isTokenExpired = (token: string): boolean => {
  const decoded = decodeToken(token);
  if (!decoded || !decoded.exp) {
    return true;
  }
  
  // exp is in seconds, Date.now() is in milliseconds
  const currentTime = Date.now() / 1000;
  return decoded.exp < currentTime;
};

/**
 * Validates a JWT token
 * @param token The JWT token to validate
 * @returns boolean indicating if the token is valid
 */
export const isTokenValid = (token: string): boolean => {
  if (!token) {
    console.warn('JWT validation - No token provided');
    return false;
  }
  
  // Check token format
  const tokenParts = token.split('.');
  if (tokenParts.length !== 3) {
    console.warn('JWT validation - Invalid token format, expected 3 parts but got', tokenParts.length);
    return false;
  }
  
  let decodedToken: DecodedToken | null = null;
  
  try {
    // Try basic decoding to see if token is well-formed
    decodedToken = decodeToken(token);
    
    if (!decodedToken) {
      console.warn('JWT validation - Failed to decode token');
      return false;
    }      // Use console.debug instead of console.log to reduce console noise
    // Only log if explicitly enabled via localStorage
    if (localStorage.getItem('debug_jwt') === 'true') {
      console.debug('JWT validation - Token decoded successfully:', {
        userId: decodedToken.userId,
        companyId: decodedToken.companyId,
        exp: decodedToken.exp ? new Date(decodedToken.exp * 1000).toISOString() : 'missing',
        iat: decodedToken.iat ? new Date(decodedToken.iat * 1000).toISOString() : 'missing',
      });
    }
    
    // Check if token is expired
    if (isTokenExpired(token)) {
      console.warn('JWT validation - Token is expired', {
        exp: decodedToken.exp ? new Date(decodedToken.exp * 1000).toISOString() : 'missing',
        now: new Date().toISOString()
      });
      return false;
    }
    
    // Verify token has required fields
    if (!decodedToken.userId || !decodedToken.companyId) {
      console.warn('JWT validation - Token missing required fields', { 
        hasUserId: !!decodedToken.userId, 
        hasCompanyId: !!decodedToken.companyId 
      });
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('JWT validation - Error validating token:', error);
    return false;
  }
};
