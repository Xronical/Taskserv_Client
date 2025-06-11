/*
  Warnings:

  - A unique constraint covering the columns `[companyId,clientNumber]` on the table `Client` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[companyId,jobNumber]` on the table `Job` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `clientNumber` to the `Client` table without a default value. This is not possible if the table is not empty.
  - Added the required column `jobNumber` to the `Job` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "AuditLog" ADD COLUMN     "details" JSONB,
ADD COLUMN     "ipAddress" TEXT,
ADD COLUMN     "resourceId" INTEGER,
ADD COLUMN     "resourceType" TEXT,
ADD COLUMN     "userAgent" TEXT;

-- AlterTable
ALTER TABLE "Client" ADD COLUMN     "clientNumber" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "Job" ADD COLUMN     "jobNumber" INTEGER NOT NULL;

-- CreateIndex
CREATE INDEX "AuditLog_companyId_createdAt_idx" ON "AuditLog"("companyId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_userId_idx" ON "AuditLog"("userId");

-- CreateIndex
CREATE INDEX "AuditLog_resourceType_resourceId_idx" ON "AuditLog"("resourceType", "resourceId");

-- CreateIndex
CREATE INDEX "AuditLog_action_idx" ON "AuditLog"("action");

-- CreateIndex
CREATE UNIQUE INDEX "Client_companyId_clientNumber_key" ON "Client"("companyId", "clientNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Job_companyId_jobNumber_key" ON "Job"("companyId", "jobNumber");
