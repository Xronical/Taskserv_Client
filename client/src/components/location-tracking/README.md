# Location Tracking System

This directory contains components related to the location tracking system in the TaskServ application.

## Overview

The location tracking system enables field technicians to share their location with dispatchers and administrators, making it easier to manage the workforce, assign jobs efficiently, and provide better customer service.

## Key Components

### Location Tracking Frontend

- `LocationTracker.tsx`: Background component that manages the browser's geolocation API
- `useLocationTracking.ts`: React hook that provides location tracking functionality to components
- `TechnicianMap.tsx`: Interactive Google Maps component showing technician locations
- `locationTracker.ts`: Utility class that handles the actual location updates

### Location Tracking Backend

- `location.controller.ts`: API endpoints for location data
- `location.service.ts`: Business logic for managing location data
- `location.routes.ts`: Route definitions for location API
- `UserLocation` model in Prisma schema

## How It Works

1. Users enable location tracking in their user settings
2. The `LocationTracker` component runs in the background when the app is open
3. Location updates are sent to the server every minute (configurable)
4. Administrators and dispatchers can view the locations on the Technician Map

## Privacy Considerations

- Location tracking is **opt-in only** - users must explicitly enable it in settings
- Location data is only sent when the app is actively open in the browser
- Historical location data is automatically cleaned up after a configurable period (default: 30 days)
- Only administrators and dispatchers can view the location data

## Maintenance

Run the cleanup script periodically to prevent excessive storage use:

```bash
# Manual cleanup
npx ts-node src/scripts/cleanup-location-data.ts

# Or using environment variable to customize retention period
LOCATION_DATA_RETENTION_DAYS=14 npx ts-node src/scripts/cleanup-location-data.ts
```

## Future Improvements

Potential enhancements for the location tracking system:

- Add route tracking/breadcrumbs for technician movements
- Implement geofencing for automatic job status updates
- Add ETA calculations based on current location and traffic
- Create a mobile app with background location tracking
