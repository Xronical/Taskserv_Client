import { Router, RequestHandler, Request, Response } from 'express';
import { authenticateUser } from '../middleware/auth';
import { prisma } from '../config/prisma';
import { RequestWithCompany } from '../types/custom';
import { syncJobsWithCalendar } from '../scripts/syncJobsWithCalendar';

const router = Router();

// Apply authentication middleware to debug routes
router.use(authenticateUser as RequestHandler);

// Debug route to check calendar events and jobs with scheduling
router.get('/calendar-debug', async (req: RequestWithCompany, res: Response) => {
  try {
    if (!req.companyId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    // Count jobs with scheduledAt times
    const scheduledJobsCount = await prisma.job.count({
      where: {
        companyId: req.companyId,
        scheduledAt: { not: null },
        isDeleted: false
      }
    });

    // Get a sample of scheduled jobs for examination
    const scheduledJobs = await prisma.job.findMany({
      where: {
        companyId: req.companyId,
        scheduledAt: { not: null },
        isDeleted: false
      },
      select: {
        id: true,
        title: true,
        scheduledAt: true,
        endTime: true,
        status: true,
        userId: true
      },
      take: 5
    });

    // Count calendar events
    const calendarEventsCount = await prisma.calendarEvent.count({
      where: {
        companyId: req.companyId
      }
    });

    // Count calendar events with jobId
    const jobRelatedEventsCount = await prisma.calendarEvent.count({
      where: {
        companyId: req.companyId,
        jobId: { not: null }
      }
    });

    // Get a sample of calendar events for examination
    const calendarEvents = await prisma.calendarEvent.findMany({
      where: {
        companyId: req.companyId
      },
      select: {
        id: true,
        title: true,
        startTime: true,
        endTime: true,
        userId: true,
        jobId: true
      },
      take: 5
    });

    // Find jobs that have schedules but no calendar events
    const jobsWithoutEvents = await prisma.job.findMany({
      where: {
        companyId: req.companyId,
        scheduledAt: { not: null },
        isDeleted: false,
        NOT: {
          calendarEvents: {
            some: {}
          }
        }
      },
      select: {
        id: true,
        title: true,
        scheduledAt: true,
        endTime: true,
        status: true
      },
      take: 5
    });

    res.json({
      scheduledJobsCount,
      calendarEventsCount,
      jobRelatedEventsCount,
      sampleScheduledJobs: scheduledJobs,
      sampleCalendarEvents: calendarEvents,
      jobsWithoutEventsCount: jobsWithoutEvents.length,
      jobsWithoutEvents
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'An error occurred';
    res.status(500).json({ message });
  }
});

// Route to sync jobs with calendar events
router.post('/sync-calendar', async (req: RequestWithCompany, res: Response) => {
  try {
    if (!req.companyId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    // Get all jobs with schedules that aren't deleted for this company
    const scheduledJobs = await prisma.job.findMany({
      where: {
        companyId: req.companyId,
        scheduledAt: { not: null },
        isDeleted: false
      },
      include: {
        client: true,
        jobType: true,
        calendarEvents: true // Include existing calendar events to check
      }
    });
    
    console.log(`Found ${scheduledJobs.length} scheduled jobs for company ${req.companyId}`);
    
    let createdCount = 0;
    let alreadyExistsCount = 0;
    let errors = 0;
    let jobsWithNewEvents = [];
    
    // Process each job
    for (const job of scheduledJobs) {
      try {
        // Skip if job already has a calendar event
        if (job.calendarEvents && job.calendarEvents.length > 0) {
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
        const newEvent = await prisma.calendarEvent.create({
          data: {
            title: eventTitle,
            startTime: job.scheduledAt,
            endTime: endTime || new Date(job.scheduledAt.getTime() + 60 * 60 * 1000), // 1 hour default
            companyId: job.companyId,
            userId: job.userId,
            jobId: job.id
          }
        });
        
        jobsWithNewEvents.push({
          jobId: job.id,
          eventId: newEvent.id,
          title: eventTitle
        });
        
        createdCount++;
      } catch (error) {
        console.error(`Error processing job #${job.id}:`, error);
        errors++;
      }
    }
    
    res.json({
      success: true,
      summary: {
        totalJobs: scheduledJobs.length,
        createdEvents: createdCount,
        alreadyExists: alreadyExistsCount,
        errors
      },
      jobsWithNewEvents
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'An error occurred';
    res.status(500).json({ message, success: false });
  }
});

export default router;
