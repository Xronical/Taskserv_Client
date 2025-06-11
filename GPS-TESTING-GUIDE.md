# GPS Location Tracking - Testing Guide

## 🎯 Current Status
Your GPS location tracking feature is **90% complete** and ready for testing! Here's what's implemented:

### ✅ Backend (Complete)
- **Database Schema**: UserLocation table with all necessary fields
- **API Endpoints**: All CRUD operations for location data
- **Authentication**: Proper role-based access control
- **Data Cleanup**: Automated script for old location data

### ✅ Frontend (Complete)
- **Location Tracker**: Background service for GPS tracking
- **User Settings**: Permission-based opt-in/out system
- **Map Component**: Google Maps integration for viewing technicians
- **React Hooks**: Proper state management and error handling

## 🚀 Make It Functional - Step by Step

### Step 1: Get Google Maps API Key
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable "Maps JavaScript API" and "Places API"
4. Create credentials (API Key)
5. Restrict the API key to your domain (localhost:3000 for testing)

### Step 2: Update Environment Variables
Replace `YOUR_GOOGLE_MAPS_API_KEY` in `client/.env` with your actual API key:
```
VITE_API_URL=/api
VITE_GOOGLE_MAPS_API_KEY=AIzaSyC...your-actual-key
```

**Important**: Make sure to restart your dev server after changing environment variables:
```powershell
# Stop the client if running, then restart
cd c:\Users\User\Desktop\mycrm\LATEST\Taskserv\client
npm run dev
```

### Step 3: Test the Feature
With both client and server running:

#### A. Enable Location Tracking
1. Open http://localhost:3000 in your browser
2. Login with any user account
3. Go to **User Settings** (profile icon)
4. Toggle **"Track Location"** to ON
5. Browser will prompt for location permission - **ALLOW**
6. You should see a success message

#### B. Test Location Updates
1. Open browser DevTools (F12)
2. Go to **Console** tab
3. You should see messages like:
   ```
   Location tracking started
   Location sent to server: 2025-06-08T...
   ```

#### C. View Technician Map
1. Go to **Tech Map** in the sidebar
2. You should see your location marker on the map
3. Click the marker to see your details

### Step 4: Test API Endpoints (Optional)
1. Get your JWT token from browser DevTools:
   - Application tab > Local Storage > token
2. Edit `test-location-api.js` and replace `YOUR_JWT_TOKEN_HERE`
3. Run: `node test-location-api.js`

## 🔧 Troubleshooting

### Location Permission Issues
- **Chrome**: chrome://settings/content/location
- **Firefox**: about:preferences#privacy (Location section)
- **Edge**: edge://settings/content/location

### Common Problems & Solutions

#### 1. "Location permission denied"
- Clear browser location permissions
- Use HTTPS in production (required for geolocation)
- For localhost testing, both HTTP and HTTPS work

#### 2. "Failed to load Google Maps"
- Check your API key is correct
- Ensure Maps JavaScript API is enabled
- Check browser console for specific errors

#### 3. Location not updating
- Check browser console for errors
- Verify server is receiving requests
- Check if user has `trackLocation: true` in database

#### 4. Map not showing technicians
- Ensure you're logged in as Admin or Dispatcher
- Check that technicians have location tracking enabled
- Verify recent location data exists in database

## 📊 Database Queries for Testing

Check location data in your database:

```sql
-- See all users with location tracking enabled
SELECT id, name, email, "trackLocation" FROM "User" WHERE "trackLocation" = true;

-- See recent location data
SELECT ul.*, u.name FROM "UserLocation" ul 
JOIN "User" u ON ul."userId" = u.id 
ORDER BY ul.timestamp DESC LIMIT 10;

-- Count location updates per user
SELECT u.name, COUNT(ul.id) as location_count 
FROM "User" u 
LEFT JOIN "UserLocation" ul ON u.id = ul."userId" 
GROUP BY u.id, u.name;
```

## 🎯 Next Steps for Production

1. **Mobile Optimization**: Consider PWA for better mobile tracking
2. **Background Sync**: Implement service worker for offline location storage
3. **Geofencing**: Add automatic job status updates when entering/leaving locations
4. **Route Tracking**: Store technician routes and travel history
5. **Battery Optimization**: Adjust tracking frequency based on battery level

## 🔒 Privacy & Security Notes

- Location data is only collected when users explicitly opt-in
- Only Admins/Dispatchers can view all technician locations
- Technicians can only see their own location history
- Automatic cleanup of old location data (configurable retention period)
- All location API endpoints require authentication

## 🎉 Testing Checklist

- [ ] Google Maps API key configured
- [ ] Location permission granted in browser
- [ ] User setting "Track Location" enabled
- [ ] Console shows location updates being sent
- [ ] Technician map displays user location
- [ ] Map markers clickable with user info
- [ ] Location data stored in database
- [ ] Only authorized users can access location data

Your GPS tracking feature is ready to go! Just add the Google Maps API key and start testing! 🚀
