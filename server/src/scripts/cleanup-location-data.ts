/**
 * This script cleans up old location data to prevent the database from growing too large.
 * You can run this script manually or set it up as a cron job.
 */
import { PrismaClient } from '@prisma/client';
import { LocationService } from '../services/location.service';

const prisma = new PrismaClient();
const locationService = new LocationService(prisma);

async function cleanupLocationData() {
  try {
    // Default to keeping 30 days of location data
    const daysToKeep = process.env.LOCATION_DATA_RETENTION_DAYS 
      ? parseInt(process.env.LOCATION_DATA_RETENTION_DAYS) 
      : 30;
    
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
    
    console.log(`Cleaning up location data older than ${cutoffDate.toISOString()}`);
    
    // Delete old records
    const deleted = await locationService.cleanupOldLocationData(cutoffDate);
    
    console.log(`Successfully deleted ${deleted} old location records.`);
  } catch (error) {
    console.error('Error cleaning up location data:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the cleanup if this script is executed directly
if (require.main === module) {
  cleanupLocationData()
    .then(() => console.log('Location data cleanup completed'))
    .catch(console.error);
}

export default cleanupLocationData;
