/*
  Warnings:

  - Added the required column `updatedAt` to the `PaymentItem` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "PaymentItem" DROP CONSTRAINT "PaymentItem_jobItemId_fkey";

-- DropForeignKey
ALTER TABLE "PaymentItem" DROP CONSTRAINT "PaymentItem_paymentId_fkey";

-- AlterTable
ALTER TABLE "PaymentItem" ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- CreateIndex
CREATE INDEX "JobItem_jobId_idx" ON "JobItem"("jobId");

-- CreateIndex
CREATE INDEX "JobItem_pricebookItemId_idx" ON "JobItem"("pricebookItemId");

-- CreateIndex
CREATE INDEX "JobItem_taxRateId_idx" ON "JobItem"("taxRateId");

-- CreateIndex
CREATE INDEX "PaymentItem_paymentId_idx" ON "PaymentItem"("paymentId");

-- CreateIndex
CREATE INDEX "PaymentItem_jobItemId_idx" ON "PaymentItem"("jobItemId");

-- AddForeignKey
ALTER TABLE "PaymentItem" ADD CONSTRAINT "PaymentItem_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentItem" ADD CONSTRAINT "PaymentItem_jobItemId_fkey" FOREIGN KEY ("jobItemId") REFERENCES "JobItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
