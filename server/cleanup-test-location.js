// Script to clean up test location data
const { PrismaClient } = require('@prisma/client');

async function cleanupTestData() {
  const prisma = new PrismaClient();
  
  try {
    console.log('Cleaning up test location data...');
    
    // Delete the test location record (New York coordinates)
    const result = await prisma.userLocation.deleteMany({
      where: {
        latitude: 40.7128,
        longitude: -74.006
      }
    });
    
    console.log(`Deleted ${result.count} test location record(s)`);
    
    // Verify cleanup
    const remainingLocations = await prisma.userLocation.findMany({
      include: {
        user: {
          select: {
            name: true,
            email: true
          }
        }
      }
    });
    
    console.log(`\nRemaining location records: ${remainingLocations.length}`);
    remainingLocations.forEach(location => {
      console.log(`- ${location.user.name}: ${location.latitude}, ${location.longitude}`);
    });
    
  } catch (error) {
    console.error('Error cleaning up test data:', error);
  } finally {
    await prisma.$disconnect();
  }
}

cleanupTestData();
