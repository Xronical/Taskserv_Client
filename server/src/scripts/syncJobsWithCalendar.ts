import { prisma } from '../config/prisma';

/**
 * This script synchronizes calendar events with jobs by:
 * 1. Finding all jobs with scheduledAt dates
 * 2. Checking if they have corresponding calendar events
 * 3. Creating missing calendar events for jobs that need them
 */
async function syncJobsWithCalendar() {
  try {
    console.log('Starting job-calendar synchronization...');
    
    // Get all jobs with schedules that aren't deleted
    const scheduledJobs = await prisma.job.findMany({
      where: {
        scheduledAt: { not: null },
        isDeleted: false
      },
      include: {
        client: true,
        jobType: true,
        calendarEvents: true // Include existing calendar events to check
      }
    });
    
    console.log(`Found ${scheduledJobs.length} scheduled jobs`);
    
    let createdCount = 0;
    let alreadyExistsCount = 0;
    let errors = 0;
    
    // Process each job
    for (const job of scheduledJobs) {
      try {
        // Skip if job already has a calendar event
        if (job.calendarEvents && job.calendarEvents.length > 0) {
          console.log(`Job #${job.id} already has ${job.calendarEvents.length} calendar events`);
          alreadyExistsCount++;
          continue;
        }
        
        // Calculate end time if not provided
        let endTime = job.endTime;
        if (!endTime && job.scheduledAt) {
          if (job.jobType?.duration) {
            // If job type has duration in minutes, use it
            endTime = new Date(job.scheduledAt);
            endTime.setMinutes(endTime.getMinutes() + job.jobType.duration);
          } else {
            // Default to 1 hour appointment
            endTime = new Date(job.scheduledAt);
            endTime.setHours(endTime.getHours() + 1);
          }
        }
        
        // Create event title
        const clientName = job.client?.name || 'Unknown Client';
        const jobTitle = job.title || `Job #${job.id}`;
        const eventTitle = `${clientName} - ${jobTitle}`;
        
        // Create calendar event
        await prisma.calendarEvent.create({
          data: {
            title: eventTitle,
            startTime: job.scheduledAt,
            endTime: endTime || new Date(job.scheduledAt.getTime() + 60 * 60 * 1000), // 1 hour default
            companyId: job.companyId,
            userId: job.userId,
            jobId: job.id
          }
        });
        
        console.log(`Created calendar event for Job #${job.id}`);
        createdCount++;
      } catch (error) {
        console.error(`Error processing job #${job.id}:`, error);
        errors++;
      }
    }
    
    console.log('Job-calendar synchronization completed');
    console.log(`Summary: ${createdCount} events created, ${alreadyExistsCount} already existed, ${errors} errors`);
    
    return {
      totalJobs: scheduledJobs.length,
      createdEvents: createdCount,
      alreadyExists: alreadyExistsCount,
      errors
    };
  } catch (error) {
    console.error('Failed to synchronize jobs with calendar:', error);
    throw error;
  }
}

// Export the function to be used in other files
export { syncJobsWithCalendar };

// Run the function if executed directly
if (require.main === module) {
  syncJobsWithCalendar()
    .then(() => {
      console.log('Synchronization script completed successfully');
      process.exit(0);
    })
    .catch(error => {
      console.error('Synchronization script failed:', error);
      process.exit(1);
    });
}
