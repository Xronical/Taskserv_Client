import { PrismaClient, UserLocation } from '@prisma/client';
import { prisma } from '../config/prisma';

export interface LocationData {
  latitude: number;
  longitude: number;
  accuracy?: number;
  deviceId?: string;
  batteryLevel?: number;
  isMoving?: boolean;
}

export class LocationService {
  constructor(private prismaClient: PrismaClient = prisma) {}

  /**
   * Update a user's location
   */
  async updateUserLocation(userId: number, locationData: LocationData): Promise<UserLocation> {
    try {
      return await this.prismaClient.userLocation.create({
        data: {
          userId,
          latitude: locationData.latitude,
          longitude: locationData.longitude,
          accuracy: locationData.accuracy,
          deviceId: locationData.deviceId,
          batteryLevel: locationData.batteryLevel,
          isMoving: locationData.isMoving || false,
        },
      });
    } catch (error) {
      console.error('Error updating user location:', error);
      throw error;
    }
  }

  /**
   * Get a user's most recent location
   */
  async getUserLocation(userId: number): Promise<UserLocation | null> {
    try {
      return await this.prismaClient.userLocation.findFirst({
        where: { userId },
        orderBy: { timestamp: 'desc' },
      });
    } catch (error) {
      console.error('Error fetching user location:', error);
      throw error;
    }
  }

  /**
   * Get location history for a user
   */
  async getUserLocationHistory(
    userId: number, 
    startTime?: Date, 
    endTime?: Date,
    limit: number = 100
  ): Promise<UserLocation[]> {
    try {
      const whereClause: any = { userId };
      
      if (startTime || endTime) {
        whereClause.timestamp = {};
        if (startTime) whereClause.timestamp.gte = startTime;
        if (endTime) whereClause.timestamp.lte = endTime;
      }

      return await this.prismaClient.userLocation.findMany({
        where: whereClause,
        orderBy: { timestamp: 'desc' },
        take: limit,
      });
    } catch (error) {
      console.error('Error fetching user location history:', error);
      throw error;
    }
  }

  /**
   * Get current locations for all active users in a company who have tracking enabled
   */
  async getCompanyUserLocations(companyId: number): Promise<any[]> {
    try {
      // Get all users with trackLocation enabled
      const users = await this.prismaClient.user.findMany({
        where: {
          companyId,
          isActive: true,
          trackLocation: true,
        },
        select: {
          id: true,
          name: true,
          role: true,
          scheduleColor: true,
        },
      });

      // Get the most recent location for each user
      const userLocations = await Promise.all(
        users.map(async (user) => {
          const location = await this.getUserLocation(user.id);
          return {
            ...user,
            location: location ? {
              latitude: location.latitude,
              longitude: location.longitude,
              accuracy: location.accuracy,
              timestamp: location.timestamp,
              isMoving: location.isMoving,
            } : null,
          };
        })
      );

      return userLocations.filter(u => u.location !== null);
    } catch (error) {
      console.error('Error fetching company user locations:', error);
      throw error;
    }
  }

  /**
   * Clean up old location data (can be run as a scheduled task)
   */
  async cleanupOldLocationData(olderThan: Date): Promise<number> {
    try {
      const result = await this.prismaClient.userLocation.deleteMany({
        where: {
          timestamp: {
            lt: olderThan,
          },
        },
      });
      return result.count;
    } catch (error) {
      console.error('Error cleaning up old location data:', error);
      throw error;
    }
  }
}
