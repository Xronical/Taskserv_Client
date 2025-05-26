"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FileAttachmentService = void 0;
const prisma_1 = require("../config/prisma");
class FileAttachmentService {
    static async create(data) {
        return prisma_1.prisma.fileAttachment.create({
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
    static async findAllByJobId(jobId) {
        return prisma_1.prisma.fileAttachment.findMany({
            where: {
                jobId
            },
            orderBy: {
                id: 'desc'
            }
        });
    }
    static async findById(id) {
        return prisma_1.prisma.fileAttachment.findUnique({
            where: {
                id
            }
        });
    }
    static async delete(id) {
        return prisma_1.prisma.fileAttachment.delete({
            where: {
                id
            }
        });
    }
}
exports.FileAttachmentService = FileAttachmentService;
