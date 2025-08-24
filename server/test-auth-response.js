// Test script to verify auth endpoint returns trackLocation field

async function testLogin() {
  try {
    console.log('Testing login endpoint...');
    
    const response = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'admin@taskserv.example.com',
        password: 'admin123'
      })
    });

    const data = await response.json();
    
    console.log('Login response status:', response.status);
    console.log('Login response body:', JSON.stringify(data, null, 2));
    
    if (data.user) {
      console.log('\n=== USER OBJECT ANALYSIS ===');
      console.log('Has trackLocation field:', 'trackLocation' in data.user);
      console.log('trackLocation value:', data.user.trackLocation);
      console.log('trackLocation type:', typeof data.user.trackLocation);
    }
    
  } catch (error) {
    console.error('Error testing login:', error);
  }
}

testLogin();
