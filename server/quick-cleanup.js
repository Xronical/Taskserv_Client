// Quick script to delete test location data
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

prisma.userLocation.deleteMany({
  where: {
    OR: [
      { latitude: 40.7128 },
      { deviceId: 'test_device_123' }
    ]
  }
}).then(result => {
  console.log(`Deleted ${result.count} test location records`);
  return prisma.$disconnect();
}).catch(console.error);
