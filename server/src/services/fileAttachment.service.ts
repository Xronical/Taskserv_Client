import { prisma } from '../config/prisma';
import { FileAttachment } from '.prisma/client';

type FileAttachmentCreateData = {
  fileUrl: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  jobId: number;
  uploadedBy?: string;
};

export class FileAttachmentService {
  static async create(data: FileAttachmentCreateData): Promise<FileAttachment> {
    return prisma.fileAttachment.create({
      data: {
        fileUrl: data.fileUrl,
        fileName: data.fileName || 'Untitled',
        fileType: data.fileType || 'application/octet-stream',
        fileSize: data.fileSize || 0,
        uploadedBy: data.uploadedBy,
        job: { connect: { id: data.jobId } }
      }
    });
  }

  static async findAllByJobId(jobId: number): Promise<FileAttachment[]> {
    return prisma.fileAttachment.findMany({
      where: {
        jobId
      },
      orderBy: {
        id: 'desc'
      }
    });
  }

  static async findById(id: number): Promise<FileAttachment | null> {
    return prisma.fileAttachment.findUnique({
      where: {
        id
      }
    });
  }

  static async delete(id: number): Promise<FileAttachment> {
    return prisma.fileAttachment.delete({
      where: {
        id
      }
    });
  }
}
