import { prisma } from '../config/prisma';

interface CreateCompanyInput {
  name: string;
}

interface NumberingSettingsInput {
  useCodedJobIdentifiers: boolean;
  startingJobNumber: number;
}

export class CompanyService {
  static async create(input: CreateCompanyInput) {
    const { name } = input;
    
    return prisma.company.create({
      data: {
        name,
      },
    });
  }

  static async findById(id: number) {
    return prisma.company.findUnique({
      where: { id },
    });
  }

  static async updateNumberingSettings(companyId: number, settings: NumberingSettingsInput) {
    return prisma.company.update({
      where: { id: companyId },
      data: {
        useCodedJobIdentifiers: settings.useCodedJobIdentifiers,
        startingJobNumber: settings.startingJobNumber,
      },
    });
  }
}
