import { useState, useEffect } from 'react';
import { locationTracker } from '../utils/locationTracker';
import { useAuth } from './useAuth';

interface UseLocationTrackingOptions {
  enabled?: boolean;
  updateIntervalSeconds?: number;
  onError?: (error: GeolocationPositionError) => void;
}

export function useLocationTracking({
  enabled = true,
  updateIntervalSeconds = 300, // Default to 5 minutes
  onError
}: UseLocationTrackingOptions = {}) {
  const [isTracking, setIsTracking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  // Handle errors
  const handleError = (err: GeolocationPositionError) => {
    let errorMessage: string;
    
    switch (err.code) {
      case err.PERMISSION_DENIED:
        errorMessage = 'Location permission denied. Please enable location services for this site.';
        break;
      case err.POSITION_UNAVAILABLE:
        errorMessage = 'Location information is unavailable.';
        break;
      case err.TIMEOUT:
        errorMessage = 'Location request timed out.';
        break;
      default:
        errorMessage = 'An unknown error occurred while trying to access your location.';
    }
    
    setError(errorMessage);
    
    // Call custom error handler if provided
    if (onError) {
      onError(err);
    }
  };
  // Start tracking when component mounts if enabled
  useEffect(() => {
    // Don't track if no user or user hasn't enabled tracking
    if (!user || !user.trackLocation || !enabled) {
      locationTracker.stopTracking();
      setIsTracking(false);
      return;
    }
    
    // Start tracking
    const success = locationTracker.startTracking(updateIntervalSeconds, handleError);
    setIsTracking(success);
    
    // Clean up
    return () => {
      locationTracker.stopTracking();
      setIsTracking(false);
    };
  }, [user?.id, user?.trackLocation, enabled, updateIntervalSeconds]);

  // Update tracking status if it changes externally
  useEffect(() => {
    setIsTracking(locationTracker.isCurrentlyTracking());
  }, []);

  return {
    isTracking,
    error,
    getCurrentLocation: locationTracker.getCurrentLocation.bind(locationTracker),
    startTracking: () => {
      const success = locationTracker.startTracking(updateIntervalSeconds, handleError);
      setIsTracking(success);
      return success;
    },
    stopTracking: () => {
      locationTracker.stopTracking();
      setIsTracking(false);
    }
  };
}
