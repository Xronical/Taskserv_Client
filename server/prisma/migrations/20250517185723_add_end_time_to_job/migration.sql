-- AlterTable
ALTER TABLE "Job" ADD COLUMN     "endTime" TIMESTAMP(3),
ADD COLUMN     "jobAddress" TEXT,
ADD COLUMN     "jobCity" TEXT,
ADD COLUMN     "jobContactEmail" TEXT,
ADD COLUMN     "jobContactName" TEXT,
ADD COLUMN     "jobContactPhone" TEXT,
ADD COLUMN     "jobCountry" TEXT,
ADD COLUMN     "jobState" TEXT,
ADD COLUMN     "jobUnit" TEXT,
ADD COLUMN     "jobZipCode" TEXT,
ADD COLUMN     "source" TEXT,
ADD COLUMN     "tags" TEXT[] DEFAULT ARRAY[]::TEXT[];
