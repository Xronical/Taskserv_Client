import { api } from './apiConfig';

interface LocationData {
  latitude: number;
  longitude: number;
  accuracy?: number;
  deviceId?: string;
  batteryLevel?: number;
  isMoving?: boolean;
}

class LocationTracker {
  private watchId: number | null = null;
  private isTracking: boolean = false;
  private updateInterval: number = 60000; // 1 minute default
  private updateIntervalId: number | null = null;
  private lastPosition: GeolocationPosition | null = null;
  private deviceId: string;
  private onError: (error: GeolocationPositionError) => void;
  private lastLogTime: number = 0;

  constructor() {
    // Generate a unique device ID if not already stored
    const storedDeviceId = localStorage.getItem('deviceId');
    this.deviceId = storedDeviceId || `device_${Math.random().toString(36).substring(2, 15)}`;
    
    if (!storedDeviceId) {
      localStorage.setItem('deviceId', this.deviceId);
    }

    // Default error handler
    this.onError = (error: GeolocationPositionError) => {
      console.error('Location tracking error:', error.message);
    };
  }
  /**
   * Start tracking location
   * @param intervalSeconds How often to send updates to the server (in seconds)
   * @param errorCallback Optional callback for location errors
   */
  public startTracking(intervalSeconds: number = 300, errorCallback?: (error: GeolocationPositionError) => void): boolean {
    // Check if the browser supports geolocation
    if (!navigator.geolocation) {
      console.error('Geolocation is not supported by this browser');
      return false;
    }

    // Don't start if already tracking
    if (this.isTracking) {
      return true;
    }

    // Set custom error handler if provided
    if (errorCallback) {
      this.onError = errorCallback;
    }

    // Set update interval
    this.updateInterval = intervalSeconds * 1000;

    try {
      // Start watching position
      this.watchId = navigator.geolocation.watchPosition(
        this.handlePositionUpdate.bind(this),
        this.onError,
        {
          enableHighAccuracy: true,
          maximumAge: 30000, // 30 seconds
          timeout: 27000 // 27 seconds
        }
      );

      // Set up interval for sending updates to server
      this.updateIntervalId = setInterval(() => {
        if (this.lastPosition) {
          this.sendLocationToServer(this.lastPosition);
        }
      }, this.updateInterval);      this.isTracking = true;
      console.log('Location tracking started with 5-minute intervals');
      return true;
    } catch (error) {
      console.error('Error starting location tracking:', error);
      return false;
    }
  }

  /**
   * Stop tracking location
   */
  public stopTracking(): void {
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }

    if (this.updateIntervalId) {
      clearInterval(this.updateIntervalId);
      this.updateIntervalId = null;
    }    this.isTracking = false;
    console.log('Location tracking stopped');
  }

  /**
   * Check if tracking is currently active
   */
  public isCurrentlyTracking(): boolean {
    return this.isTracking;
  }

  /**
   * Request current location once
   */
  public getCurrentLocation(): Promise<GeolocationPosition> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          this.sendLocationToServer(position);
          resolve(position);
        },
        (error) => {
          this.onError(error);
          reject(error);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
    });
  }
  private handlePositionUpdate(position: GeolocationPosition): void {
    // Send to server immediately on each position update
    this.sendLocationToServer(position);
    this.lastPosition = position;
  }
  private async sendLocationToServer(position: GeolocationPosition): Promise<void> {
    try {
      const coords = position.coords;
      
      // Get battery level if available
      let batteryLevel: number | undefined;
      
      if ('getBattery' in navigator) {
        try {
          // @ts-ignore: Typescript doesn't know about the getBattery API
          const battery = await navigator.getBattery();
          batteryLevel = battery.level * 100; // Convert to percentage
        } catch (e) {
          // Silently handle battery API errors
        }
      }
      
      const locationData: LocationData = {
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracy: coords.accuracy,
        deviceId: this.deviceId,
        batteryLevel
      };      // Send to server with suppressed toast
      await api.post('/location', locationData, {
        headers: {
          'X-Suppress-Toast': 'true'
        }
      });
      // Reduced logging - only log every 5th update to reduce console spam
      const now = Date.now();
      if (!this.lastLogTime || now - this.lastLogTime > 5 * 60 * 1000) { // Log max every 5 minutes
        console.log('Location sent to server:', new Date().toISOString());
        this.lastLogTime = now;
      }
    } catch (error) {
      console.error('Failed to send location to server:', error);
    }
  }
}

// Export a singleton instance
export const locationTracker = new LocationTracker();
