# Geoapify API Integration

This document explains how to set up and use the Geoapify API for address autocomplete functionality in the TaskServ CRM.

## About Geoapify

Geoapify provides geocoding, routing, and map services via API. We're using their Geocoding Autocomplete API to provide address suggestions as users type.

## Getting a Geoapify API Key

1. Go to [Geoapify](https://www.geoapify.com/) and create an account.
2. Once logged in, navigate to your dashboard.
3. Create a new project or use an existing one.
4. Generate an API key for your project.
5. Copy the API key for use in the application.

## Configuration

1. Open the file `src/utils/geoapifyConfig.ts`
2. Replace the placeholder API key with your actual Geoapify API key:

```typescript
export const GEOAPIFY_API_KEY = 'YOUR_GEOAPIFY_API_KEY'; // Replace with your actual API key
```

## How It Works

The application uses the Geoapify API to:

1. Provide address suggestions as users type in address fields
2. Auto-fill related address fields (city, state, postal code, country) when a suggestion is selected
3. Improve data accuracy by using standardized addresses

## Address Autocomplete Components

Two forms in the application now use address autocomplete:

1. **New Job Form** (`src/pages/NewJob.tsx`): When creating a new job, the address field in the Service Location section uses autocomplete.
2. **Job Details** (`src/components/job/DetailsTab.tsx`): When editing job details, the address field in the Job Location section uses autocomplete.

## Usage

1. Start typing in an address field that has autocomplete enabled.
2. A dropdown will appear with matching address suggestions.
3. Select an address from the dropdown.
4. Related fields (city, state, postal code, country) will be automatically filled.

## API Considerations

- The free tier of Geoapify has a limit of 3,000 requests per day.
- The API requests are debounced (delayed until typing stops) to minimize unnecessary requests.
- Error handling is in place to gracefully handle API failures.
