-- CreateTable
CREATE TABLE "CalendarSettings" (
    "id" SERIAL NOT NULL,
    "companyId" INTEGER NOT NULL,
    "daySettings" JSONB NOT NULL,
    "visibleHours" JSONB NOT NULL,
    "showDoneJobs" BOOLEAN NOT NULL DEFAULT true,
    "colorBy" TEXT NOT NULL,
    "scheduleFormat" TEXT NOT NULL DEFAULT '{{client_name}} - {{job_type}}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CalendarSettings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CalendarSettings_companyId_key" ON "CalendarSettings"("companyId");

-- AddForeignKey
ALTER TABLE "CalendarSettings" ADD CONSTRAINT "CalendarSettings_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
