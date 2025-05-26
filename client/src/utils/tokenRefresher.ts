import { api } from './apiConfig';
import { isTokenValid, decodeToken } from './jwt';

const TOKEN_REFRESH_INTERVAL = 60000; // 1 minute
const TOKEN_REFRESH_THRESHOLD = 15 * 60; // 15 minutes in seconds

/**
 * TokenRefresher - A utility for automatic token refresh
 * 
 * This utility periodically checks the JWT token expiration
 * and refreshes it when needed to ensure continuous authentication.
 */
class TokenRefresher {
  private refreshInterval: number | null = null;
  private refreshInProgress = false;
  
  /**
   * Start the token refresh monitoring
   */
  public start(): void {
    if (this.refreshInterval) {
      return; // Already started
    }
    
    // Do an immediate check
    this.checkAndRefreshToken();
    
    // Start periodic checking
    this.refreshInterval = window.setInterval(() => {
      this.checkAndRefreshToken();
    }, TOKEN_REFRESH_INTERVAL);
    
    console.log('Token refresh monitoring started');
  }
  
  /**
   * Stop the token refresh monitoring
   */
  public stop(): void {
    if (this.refreshInterval) {
      window.clearInterval(this.refreshInterval);
      this.refreshInterval = null;
      console.log('Token refresh monitoring stopped');
    }
  }
  
  /**
   * Check token expiration and refresh if needed
   */
  private async checkAndRefreshToken(): Promise<void> {
    if (this.refreshInProgress) {
      return;
    }
    
    const token = localStorage.getItem('token');
    if (!token) {
      return; // No token to refresh
    }
    
    try {
      const decoded = decodeToken(token);
      if (!decoded || !decoded.exp) {
        return; // Invalid token, let auth interceptor handle it
      }
      
      const now = Math.floor(Date.now() / 1000);
      const timeUntilExpiry = decoded.exp - now;
      
      // If token is about to expire (less than threshold), refresh it
      if (timeUntilExpiry < TOKEN_REFRESH_THRESHOLD) {
        console.log(`Token will expire in ${timeUntilExpiry} seconds, refreshing...`);
        await this.refreshToken();
      }
    } catch (error) {
      console.error('Error checking token expiration:', error);
    }
  }
  
  /**
   * Perform token refresh
   */
  private async refreshToken(): Promise<void> {
    this.refreshInProgress = true;
    
    try {
      // Call the refresh token endpoint
      const response = await api.post('/auth/refresh-token');
      
      if (response.data && response.data.token) {
        const newToken = response.data.token;
        
        // Validate new token
        if (isTokenValid(newToken)) {
          // Store the new token
          localStorage.setItem('token', newToken);
          
          // If user data also returned, update it
          if (response.data.user) {
            localStorage.setItem('user', JSON.stringify(response.data.user));
          }
          
          console.log('Token refreshed successfully');
          
          // Dispatch event to notify components
          window.dispatchEvent(new Event('auth:tokenRefreshed'));
        } else {
          console.error('Received invalid token during refresh');
        }
      } else {
        console.error('No token in refresh response');
      }
    } catch (error) {
      console.error('Error refreshing token:', error);
      
      // If refresh fails due to invalid refresh token, logout may be required
      if (error && (error as any).response && (error as any).response.status === 401) {
        console.warn('Refresh token invalid or expired, user may need to re-login');
      }
    } finally {
      this.refreshInProgress = false;
    }
  }
}

export const tokenRefresher = new TokenRefresher();
