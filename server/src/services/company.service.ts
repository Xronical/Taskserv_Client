import { prisma } from '../config/prisma';

interface CreateCompanyInput {
  name: string;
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
}
