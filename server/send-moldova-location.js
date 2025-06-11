// Script to send your real Moldova location using proper authentication

async function sendMoldovaLocation() {
  try {
    console.log('🇲🇩 Sending your real Moldova location to server...');
    
    // Step 1: Login to get a valid token
    console.log('1. Logging in as System Administrator...');
    const loginResponse = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'admin@taskserv.example.com',
        password: 'admin123'
      })
    });

    if (loginResponse.status !== 200) {
      console.error('❌ Login failed');
      return;
    }

    const loginData = await loginResponse.json();
    const token = loginData.token;
    console.log('✅ Login successful');
    
    // Step 2: Send your real Moldova coordinates
    console.log('2. Sending your real GPS location from Moldova...');
    
    const realLocationData = {
      latitude: 46.9958656,      // Your real coordinates
      longitude: 28.8456704,     // Your real coordinates  
      accuracy: 1134.8067943012427,  // Your GPS accuracy
      deviceId: 'moldova_gps_' + Date.now()
    };
    
    const locationResponse = await fetch('http://localhost:5000/api/location', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(realLocationData)
    });
    
    if (locationResponse.status === 201) {
      console.log('🎯 SUCCESS! Your Moldova location has been saved to the database');
      console.log('📍 Coordinates:', realLocationData.latitude, realLocationData.longitude);
      console.log('🇲🇩 Location: Moldova (confirmed)');
      console.log('🎯 Accuracy:', realLocationData.accuracy, 'meters');
      console.log('\n✨ Your real location is now in the system!');
    } else {
      const errorData = await locationResponse.text();
      console.log('❌ Failed to save location:', errorData);
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

sendMoldovaLocation().then(() => {
  console.log('Script completed');
}).catch(err => {
  console.error('Script error:', err);
});
