/*
  Warnings:

  - The values [Draft,Sent,Rejected] on the enum `EstimateStatus` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "EstimateStatus_new" AS ENUM ('Unsent', 'Pending', 'Approved', 'Declined', 'Won', 'Archived');
ALTER TABLE "Estimate" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Estimate" ALTER COLUMN "status" TYPE "EstimateStatus_new" USING ("status"::text::"EstimateStatus_new");
ALTER TYPE "EstimateStatus" RENAME TO "EstimateStatus_old";
ALTER TYPE "EstimateStatus_new" RENAME TO "EstimateStatus";
DROP TYPE "EstimateStatus_old";
ALTER TABLE "Estimate" ALTER COLUMN "status" SET DEFAULT 'Unsent';
COMMIT;

-- AlterTable
ALTER TABLE "Estimate" ALTER COLUMN "status" SET DEFAULT 'Unsent';
