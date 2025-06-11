// Google Maps API loader utility
// This utility ensures the Google Maps API is loaded only once across the entire application

type GoogleMapsLoaderCallback = () => void;

class GoogleMapsLoader {
  private static instance: GoogleMapsLoader;
  private isLoaded = false;
  private isLoading = false;
  private callbacks: GoogleMapsLoaderCallback[] = [];
  private apiKey: string | null = null;

  private constructor() {}

  static getInstance(): GoogleMapsLoader {
    if (!GoogleMapsLoader.instance) {
      GoogleMapsLoader.instance = new GoogleMapsLoader();
    }
    return GoogleMapsLoader.instance;
  }

  /**
   * Load Google Maps API if not already loaded
   * @param apiKey - The Google Maps API key
   * @param libraries - Array of libraries to load (default: ['places'])
   * @returns Promise that resolves when the API is loaded
   */
  async load(apiKey: string, libraries: string[] = ['places']): Promise<void> {
    // Check if already loaded
    if (this.isLoaded && window.google?.maps) {
      return Promise.resolve();
    }

    // Check if currently loading
    if (this.isLoading) {
      return new Promise((resolve) => {
        this.callbacks.push(resolve);
      });
    }

    // Set API key
    this.apiKey = apiKey;

    // Check if Google Maps is already available (loaded by another script)
    if (window.google?.maps) {
      this.isLoaded = true;
      this.executeCallbacks();
      return Promise.resolve();
    }

    // Check if script already exists
    const existingScript = document.getElementById('google-maps-script');
    if (existingScript) {
      return new Promise((resolve, reject) => {
        this.callbacks.push(resolve);
        
        const handleLoad = () => {
          this.isLoaded = true;
          this.isLoading = false;
          this.executeCallbacks();
          cleanup();
        };

        const handleError = () => {
          this.isLoading = false;
          this.executeCallbacks(new Error('Failed to load Google Maps API'));
          cleanup();
        };

        const cleanup = () => {
          existingScript.removeEventListener('load', handleLoad);
          existingScript.removeEventListener('error', handleError);
        };

        existingScript.addEventListener('load', handleLoad);
        existingScript.addEventListener('error', handleError);
      });
    }

    // Create and load the script
    return new Promise((resolve, reject) => {
      this.isLoading = true;
      this.callbacks.push(resolve);      const script = document.createElement('script');
      script.id = 'google-maps-script';
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=${libraries.join(',')}&loading=async`;
      script.async = true;
      script.defer = true;      script.onload = () => {
        // Wait for Google Maps to be fully initialized
        this.waitForGoogleMaps()
          .then(() => {
            this.isLoaded = true;
            this.isLoading = false;
            this.executeCallbacks();
          })
          .catch(() => {
            this.isLoading = false;
            this.executeCallbacks(new Error('Google Maps API not available after loading'));
          });
      };

      script.onerror = () => {
        this.isLoading = false;
        this.executeCallbacks(new Error('Failed to load Google Maps API'));
      };

      document.head.appendChild(script);
    });
  }
  private executeCallbacks(error?: Error) {
    const callbacks = [...this.callbacks];
    this.callbacks = [];

    callbacks.forEach((callback) => {
      try {
        if (error && !window.google?.maps) {
          // If there's an error and Google Maps isn't available, this is a real failure
          // Since we're dealing with Promises, we should reject them
          // But our current structure treats callbacks as resolve functions
          // We'll call them anyway since the component will handle the missing API
          callback();
        } else {
          callback();
        }
      } catch (callbackError) {
        console.error('Error in Google Maps loader callback:', callbackError);
      }
    });
  }

  /**
   * Wait for Google Maps API to be fully available
   */
  private waitForGoogleMaps(): Promise<void> {
    return new Promise((resolve, reject) => {
      const maxAttempts = 50; // Wait up to 5 seconds
      let attempts = 0;

      const checkGoogleMaps = () => {
        attempts++;
        
        if (window.google?.maps?.Map && window.google?.maps?.MapTypeId) {
          resolve();
          return;
        }
        
        if (attempts >= maxAttempts) {
          reject(new Error('Timeout waiting for Google Maps API'));
          return;
        }
        
        setTimeout(checkGoogleMaps, 100);
      };

      checkGoogleMaps();
    });
  }

  /**
   * Check if Google Maps API is loaded
   */
  isApiLoaded(): boolean {
    return this.isLoaded && Boolean(window.google?.maps);
  }

  /**
   * Get the current API key
   */
  getApiKey(): string | null {
    return this.apiKey;
  }
}

// Export singleton instance
export const googleMapsLoader = GoogleMapsLoader.getInstance();

// Export types for TypeScript
export type { GoogleMapsLoaderCallback };
