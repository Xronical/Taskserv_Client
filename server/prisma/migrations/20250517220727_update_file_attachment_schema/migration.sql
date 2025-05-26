-- AlterTable
ALTER TABLE "FileAttachment" ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "fileName" TEXT NOT NULL DEFAULT 'Untitled',
ADD COLUMN     "fileSize" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "fileType" TEXT NOT NULL DEFAULT 'application/octet-stream',
ADD COLUMN     "uploadedBy" TEXT;
