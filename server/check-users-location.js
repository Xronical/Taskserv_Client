const { PrismaClient } = require('@prisma/client');

async function checkUsers() {
  const prisma = new PrismaClient();
  
  try {
    console.log('Connecting to database...');
    
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        trackLocation: true,
        isActive: true,
        companyId: true,
        company: {
          select: {
            name: true
          }
        }
      }
    });
    
    console.log('=== USERS IN DATABASE ===');
    console.log(`Found ${users.length} users:`);
    
    if (users.length === 0) {
      console.log('No users found in database!');
    }
    
    users.forEach(user => {
      console.log(`\nUser ID: ${user.id}`);
      console.log(`Name: ${user.name}`);
      console.log(`Email: ${user.email}`);
      console.log(`Role: ${user.role}`);
      console.log(`Active: ${user.isActive}`);
      console.log(`Track Location: ${user.trackLocation}`);
      console.log(`Company: ${user.company?.name} (ID: ${user.companyId})`);
    });
    
    // Check for any location data
    const locations = await prisma.userLocation.findMany({
      include: {
        user: {
          select: {
            name: true,
            email: true
          }
        }
      }
    });
    
    console.log('\n=== LOCATION DATA ===');
    console.log(`Found ${locations.length} location records:`);
    
    if (locations.length === 0) {
      console.log('No location data found in database!');
    }
    
    locations.forEach(location => {
      console.log(`\nUser: ${location.user.name} (${location.user.email})`);
      console.log(`Coordinates: ${location.latitude}, ${location.longitude}`);
      console.log(`Timestamp: ${location.timestamp}`);
      console.log(`Accuracy: ${location.accuracy}m`);
    });
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkUsers();
