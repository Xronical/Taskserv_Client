// GPS Location Tracking Diagnostics
// Run this in browser console to check location tracking status

console.log('🔍 GPS Location Tracking Diagnostics\n');

// Check 1: Browser Support
console.log('1. Browser Geolocation Support:');
if (navigator.geolocation) {
    console.log('✅ Geolocation API is supported');
} else {
    console.log('❌ Geolocation API is NOT supported');
}

// Check 2: User Authentication
console.log('\n2. User Authentication:');
const token = localStorage.getItem('token');
if (token) {
    console.log('✅ User is logged in');
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        console.log('   User ID:', payload.userId);
        console.log('   Role:', payload.role);
        console.log('   Company:', payload.companyId);
    } catch (e) {
        console.log('⚠️  Token format issue');
    }
} else {
    console.log('❌ User is NOT logged in');
}

// Check 3: Location Permission
console.log('\n3. Location Permission:');
if (navigator.permissions) {
    navigator.permissions.query({name: 'geolocation'}).then(function(result) {
        if (result.state == 'granted') {
            console.log('✅ Location permission GRANTED');
        } else if (result.state == 'prompt') {
            console.log('⚠️  Location permission needs to be requested');
        } else {
            console.log('❌ Location permission DENIED');
        }
    });
} else {
    console.log('⚠️  Cannot check permission status');
}

// Check 4: Current Location
console.log('\n4. Testing Current Location:');
if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
        function(position) {
            console.log('✅ Successfully got location:');
            console.log('   Latitude:', position.coords.latitude);
            console.log('   Longitude:', position.coords.longitude);
            console.log('   Accuracy:', position.coords.accuracy + 'm');
            console.log('   Timestamp:', new Date(position.timestamp));
        },
        function(error) {
            console.log('❌ Location error:');
            switch(error.code) {
                case error.PERMISSION_DENIED:
                    console.log('   Permission denied by user');
                    break;
                case error.POSITION_UNAVAILABLE:
                    console.log('   Location information unavailable');
                    break;
                case error.TIMEOUT:
                    console.log('   Location request timed out');
                    break;
                default:
                    console.log('   Unknown error occurred');
            }
        },
        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
        }
    );
} else {
    console.log('❌ Geolocation not supported');
}

// Check 5: API Connectivity
console.log('\n5. Testing API Connectivity:');
fetch('/api/location', {
    method: 'GET',
    headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
    }
})
.then(response => {
    if (response.ok) {
        console.log('✅ Location API endpoint accessible');
        return response.json();
    } else {
        console.log('❌ Location API error:', response.status, response.statusText);
    }
})
.then(data => {
    if (data) {
        console.log('   Response:', data);
    }
})
.catch(error => {
    console.log('❌ API connection error:', error.message);
});

// Check 6: Google Maps API
console.log('\n6. Google Maps API:');
if (window.google && window.google.maps) {
    console.log('✅ Google Maps API loaded');
} else {
    console.log('❌ Google Maps API not loaded');
    console.log('   Check your VITE_GOOGLE_MAPS_API_KEY in .env file');
}

console.log('\n🔍 Diagnostics complete! Check results above.');
console.log('📝 For more help, see GPS-TESTING-GUIDE.md');
