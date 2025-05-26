import { FileAttachment } from '.prisma/client';
type FileAttachmentCreateData = {
    fileUrl: string;
    fileName: string;
    fileType: string;
    fileSize: number;
    jobId: number;
    uploadedBy?: string;
};
export declare class FileAttachmentService {
    static create(data: FileAttachmentCreateData): Promise<FileAttachment>;
    static findAllByJobId(jobId: number): Promise<FileAttachment[]>;
    static findById(id: number): Promise<FileAttachment | null>;
    static delete(id: number): Promise<FileAttachment>;
}
export {};
