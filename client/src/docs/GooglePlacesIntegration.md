# Google Places API Integration

## Overview

The TaskServ application uses Google Places API for address autocomplete functionality. This provides users with intelligent address suggestions as they type, improving data accuracy and speed of entry.

## Features

- **Real-time address suggestions**: As users type in address fields, the system provides relevant address suggestions using Google's comprehensive address database
- **Automatic field population**: When an address is selected, related fields (city, state, postal code, country) are automatically filled
- **Data accuracy**: Standardized addresses from Google's database reduce typos and inconsistencies
- **Geographic coverage**: Supports addresses in the United States and Canada

## How It Works

The application uses Google Places API through two main services:

1. **AutocompleteService**: Provides address predictions as users type
2. **PlacesService**: Retrieves detailed information about selected places

## Configuration

The system automatically uses your existing Google Maps API key from the environment variable:
- `VITE_GOOGLE_MAPS_API_KEY`

No additional configuration is required as the system reuses the same API key that powers the technician map functionality.

## Usage

### In the Application

Address autocomplete is available in:
1. **New Job Form**: When creating a new job, the address field in the Service Location section uses autocomplete
2. **Job Details**: When editing job details, the address field uses autocomplete  
3. **Client Details**: When adding or editing client addresses
4. **Demo Page**: `/address-demo` - A sandbox to test the functionality

### User Experience

1. Start typing in an address field with autocomplete enabled
2. A dropdown appears with matching address suggestions from Google Places
3. Select an address from the dropdown
4. Related fields (city, state, postal code, country) are automatically populated

## Technical Implementation

### Components

- **AddressAutocomplete.tsx**: Main component that handles Google Places integration
- **googlePlacesConfig.ts**: Configuration file with types and API constants
- **googleMapsLoader.ts**: Utility for loading Google Maps/Places API (shared with map functionality)

### API Usage

The component uses:
- **google.maps.places.AutocompleteService** for getting address predictions
- **google.maps.places.PlacesService** for getting detailed place information
- Restricted to address types and US/Canada regions for relevant results

### Error Handling

- Graceful fallback when Google Places API is unavailable
- Loading states during API calls
- Error logging for debugging purposes

## Benefits

1. **Improved Data Quality**: Standardized addresses reduce errors and inconsistencies
2. **Better User Experience**: Faster data entry with intelligent suggestions
3. **Cost Effective**: Reuses existing Google Maps API key, no additional service required
4. **Reliable**: Powered by Google's comprehensive and up-to-date address database

## Troubleshooting

If address autocomplete is not working:

1. **Check API Key**: Ensure `VITE_GOOGLE_MAPS_API_KEY` is set in your `.env` file
2. **API Permissions**: Verify your Google Cloud Console project has Places API enabled
3. **Network**: Check browser developer console for any API errors
4. **Quota**: Ensure you haven't exceeded your Google Places API quota

## Migration from Geoapify

The system has been migrated from Geoapify to Google Places API to:
- Consolidate API usage under a single provider
- Improve address coverage and accuracy
- Reduce complexity by using the same API key as the map functionality
- Provide more consistent results

All existing functionality remains the same from a user perspective.
