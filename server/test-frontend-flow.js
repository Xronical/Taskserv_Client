// Test script to simulate frontend login and check location tracking behavior

async function testFrontendFlow() {
  try {
    console.log('=== Testing Frontend Login Flow ===\n');
    
    // Step 1: Login
    console.log('1. Logging in as admin...');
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

    const loginData = await loginResponse.json();
    
    if (loginResponse.status !== 200) {
      console.error('Login failed:', loginData);
      return;
    }
    
    console.log('✓ Login successful');
    console.log('User object:', JSON.stringify(loginData.user, null, 2));
    console.log('Has trackLocation:', 'trackLocation' in loginData.user);
    console.log('trackLocation value:', loginData.user.trackLocation);
    
    // Step 2: Test location endpoint
    console.log('\n2. Testing location endpoint with auth token...');
    const token = loginData.token;
    
    // Try to send a test location
    const testLocationData = {
      latitude: 40.7128,
      longitude: -74.0060,
      accuracy: 10,
      deviceId: 'test_device_123'
    };
    
    const locationResponse = await fetch('http://localhost:5000/api/location', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(testLocationData)
    });
    
    console.log('Location API status:', locationResponse.status);
    
    if (locationResponse.status === 201) {
      console.log('✓ Location data successfully sent');
    } else {
      const errorData = await locationResponse.json();
      console.log('Location API error:', errorData);
    }
    
    // Step 3: Check if location was saved
    console.log('\n3. Checking if location was saved to database...');
    // We'll use our existing database check script for this
    
  } catch (error) {
    console.error('Error in test:', error);
  }
}

testFrontendFlow();
