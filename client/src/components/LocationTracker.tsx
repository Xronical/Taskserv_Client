import React, { useEffect } from 'react';
import { useLocationTracking } from '../hooks/useLocationTracking';
import { useAuth } from '../hooks/useAuth';
import { toastService } from '../utils/toast';

interface LocationTrackerProps {
  children?: React.ReactNode;
}

/**
 * Background component that handles location tracking
 * This should be mounted once in the app and will track location
 * when the user has enabled location tracking
 */
const LocationTracker: React.FC<LocationTrackerProps> = ({ children }) => {
  const { user } = useAuth();
  const { isTracking, error } = useLocationTracking({
    enabled: user?.trackLocation === true,
    updateIntervalSeconds: 300, // Send location every 5 minutes
    onError: (err) => {
      // Only show a toast on permission denied errors
      if (err.code === err.PERMISSION_DENIED) {
        toastService.error(
          'Location tracking is enabled but location permission is denied. Please enable location services for this site.'
        );
      }
    }
  });

  // Show a toast when tracking status changes (only once per session)
  useEffect(() => {
    if (user?.trackLocation && isTracking) {
      // Only show this toast once on startup
      const hasShownTracking = sessionStorage.getItem('locationTrackingToastShown');
      if (!hasShownTracking) {
        toastService.info('Location tracking is enabled', { autoClose: 3000 });
        sessionStorage.setItem('locationTrackingToastShown', 'true');
      }
    }
  }, [isTracking, user?.trackLocation]);

  // Show error toast only for critical errors (not frequent ones)
  useEffect(() => {
    if (error && user?.trackLocation) {
      // Only show critical errors, not frequent ones
      if (error.includes('permission denied') || error.includes('not supported')) {
        toastService.error(error);
      }
    }
  }, [error, user?.trackLocation]);

  return <>{children}</>;
};

export default LocationTracker;
