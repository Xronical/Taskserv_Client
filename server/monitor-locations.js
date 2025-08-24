// Real-time location monitoring script
const { PrismaClient } = require('@prisma/client');

async function monitorLocations() {
  const prisma = new PrismaClient();
  
  try {
    console.log('=== REAL-TIME LOCATION MONITOR ===');
    console.log('Monitoring location updates every 10 seconds...');
    console.log('Press Ctrl+C to stop\n');
    
    let lastCount = 0;
    
    const checkLocations = async () => {
      try {
        const locations = await prisma.userLocation.findMany({
          include: {
            user: {
              select: {
                name: true,
                email: true,
                role: true
              }
            }
          },
          orderBy: {
            timestamp: 'desc'
          }
        });
        
        if (locations.length !== lastCount) {
          console.log(`\n[${new Date().toISOString()}] Found ${locations.length} location records:`);
          
          locations.forEach((location, index) => {
            console.log(`\n${index + 1}. ${location.user.name} (${location.user.role})`);
            console.log(`   Email: ${location.user.email}`);
            console.log(`   Coordinates: ${location.latitude}, ${location.longitude}`);
            console.log(`   Accuracy: ${location.accuracy}m`);
            console.log(`   Timestamp: ${new Date(location.timestamp).toLocaleString()}`);
            console.log(`   Device ID: ${location.deviceId}`);
            if (location.batteryLevel) {
              console.log(`   Battery: ${location.batteryLevel}%`);
            }
            
            // Show approximate location (reverse geocoding would be more accurate)
            const lat = parseFloat(location.latitude);
            const lng = parseFloat(location.longitude);
            
            // Moldova coordinates are approximately:
            // Latitude: 47.0° N (between 45.5° and 48.5°)
            // Longitude: 28.0° E (between 26.5° and 30.0°)
            
            if (lat >= 45.5 && lat <= 48.5 && lng >= 26.5 && lng <= 30.0) {
              console.log(`   🇲🇩 Location appears to be in MOLDOVA`);
            } else {
              console.log(`   🌍 Location appears to be outside Moldova`);
            }
          });
          
          lastCount = locations.length;
        } else if (locations.length === 0) {
          console.log(`[${new Date().toLocaleTimeString()}] No location data yet - waiting for GPS tracking...`);
        }
        
      } catch (error) {
        console.error('Error checking locations:', error);
      }
    };
    
    // Initial check
    await checkLocations();
    
    // Check every 10 seconds
    const interval = setInterval(checkLocations, 10000);
    
    // Handle Ctrl+C
    process.on('SIGINT', async () => {
      console.log('\n\nStopping location monitor...');
      clearInterval(interval);
      await prisma.$disconnect();
      process.exit(0);
    });
    
  } catch (error) {
    console.error('Error starting location monitor:', error);
    await prisma.$disconnect();
  }
}

monitorLocations();
