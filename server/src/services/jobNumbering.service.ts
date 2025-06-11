import { prisma } from '../config/prisma';

export class JobNumberingService {
  private static readonly LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // Excluding I, O to avoid confusion
  private static readonly NUMBERS = '23456789'; // Excluding 0, 1 to avoid confusion
  private static readonly IDENTIFIER_LENGTH = 6;

  /**
   * Generate a truly random alphanumeric job identifier
   * Format: 6 characters with mixed letters and numbers (1-3 numbers in any combination)
   * Examples: X2K4JJ, B7M9QP, D5N8RT, 3JR8K2, 74JMNG
   */
  private static generateRandomIdentifier(): string {
    const allChars = this.LETTERS + this.NUMBERS;
    let result = '';
    
    // Generate 6 random characters
    for (let i = 0; i < this.IDENTIFIER_LENGTH; i++) {
      const randomIndex = Math.floor(Math.random() * allChars.length);
      result += allChars[randomIndex];
    }
    
    // Ensure we have 1-3 numbers
    const numberCount = (result.match(/[2-9]/g) || []).length;
    
    if (numberCount === 0) {
      // Replace 1-3 random positions with numbers
      const positionsToReplace = this.getRandomPositions(1 + Math.floor(Math.random() * 3));
      for (const pos of positionsToReplace) {
        const randomNumber = this.NUMBERS[Math.floor(Math.random() * this.NUMBERS.length)];
        result = result.substring(0, pos) + randomNumber + result.substring(pos + 1);
      }
    } else if (numberCount > 3) {
      // Replace excess numbers with letters to ensure max 3 numbers
      const numberPositions = [];
      for (let i = 0; i < result.length; i++) {
        if (this.NUMBERS.includes(result[i])) {
          numberPositions.push(i);
        }
      }
      
      // Randomly select positions to replace with letters
      const positionsToReplace = numberPositions
        .sort(() => Math.random() - 0.5)
        .slice(0, numberCount - 3);
      
      for (const pos of positionsToReplace) {
        const randomLetter = this.LETTERS[Math.floor(Math.random() * this.LETTERS.length)];
        result = result.substring(0, pos) + randomLetter + result.substring(pos + 1);
      }
    }
    
    return result;
  }
  /**
   * Get random positions within the identifier length
   */
  private static getRandomPositions(count: number): number[] {
    const positions: number[] = [];
    while (positions.length < count) {
      const pos = Math.floor(Math.random() * this.IDENTIFIER_LENGTH);
      if (!positions.includes(pos)) {
        positions.push(pos);
      }
    }
    return positions;
  }

  /**
   * Get the next job identifier for a company
   * Returns either a sequential number or alphanumeric code based on company settings
   */
  static async getNextJobIdentifier(companyId: number): Promise<{
    jobNumber: number;
    jobIdentifier?: string;
  }> {    // Get company settings
    const company = await prisma.company.findUnique({
      where: { id: companyId }
    });

    if (!company) {
      throw new Error('Company not found');
    }

    // Get the current highest job number for this company
    const lastJob = await prisma.job.findFirst({
      where: { companyId },
      orderBy: { jobNumber: 'desc' },
      select: { jobNumber: true }
    });    // Calculate next job number
    const currentMax = lastJob?.jobNumber || 0;
    const startingNumber = (company as any).startingJobNumber || 1;
    const nextJobNumber = Math.max(currentMax + 1, startingNumber);    // If using coded identifiers, generate random alphanumeric code
    if (company.useCodedJobIdentifiers) {
      let identifier: string;
      let attempts = 0;
      const maxAttempts = 100;

      do {
        // Generate a truly random identifier
        identifier = this.generateRandomIdentifier();
        
        // Check if this identifier already exists for this company
        const existingJob = await prisma.job.findFirst({
          where: {
            companyId,
            jobIdentifier: identifier
          }
        });

        if (!existingJob) {
          return {
            jobNumber: nextJobNumber,
            jobIdentifier: identifier
          };
        }

        attempts++;
      } while (attempts < maxAttempts);

      throw new Error('Failed to generate unique job identifier after maximum attempts');
    }

    // For sequential numbering, just return the number
    return {
      jobNumber: nextJobNumber
    };
  }

  /**
   * Get the display identifier for a job
   * Returns either the alphanumeric identifier or the job number
   */
  static getDisplayIdentifier(job: { jobNumber: number; jobIdentifier?: string | null }): string {
    return job.jobIdentifier || job.jobNumber.toString();
  }

  /**
   * Find a job by its display identifier (either number or alphanumeric code)
   */
  static async findJobByIdentifier(companyId: number, identifier: string) {
    // First try to find by jobIdentifier (alphanumeric)
    let job = await prisma.job.findFirst({
      where: {
        companyId,
        jobIdentifier: identifier,
        isDeleted: false
      }
    });

    // If not found and identifier is numeric, try jobNumber
    if (!job && /^\d+$/.test(identifier)) {
      const jobNumber = parseInt(identifier, 10);
      job = await prisma.job.findFirst({
        where: {
          companyId,
          jobNumber,
          isDeleted: false
        }
      });
    }

    return job;
  }  /**
   * Validate that a job identifier is properly formatted
   */
  static validateIdentifier(identifier: string): boolean {
    // Check if it's a valid number
    if (/^\d+$/.test(identifier)) {
      const num = parseInt(identifier, 10);
      return num > 0 && num <= 999999;
    }

    // Check if it's a valid alphanumeric code
    if (identifier.length === this.IDENTIFIER_LENGTH) {
      // Ensure it only contains valid letters and numbers
      if (!/^[A-HJ-NP-Z2-9]+$/.test(identifier)) {
        return false;
      }
      
      // Count numbers in the identifier
      const numberCount = (identifier.match(/[2-9]/g) || []).length;
      
      // Verify that there's at least one letter and 1-3 numbers
      return /[A-HJ-NP-Z]/.test(identifier) && 
             numberCount >= 1 && 
             numberCount <= 3;
    }

    return false;
  }
}
