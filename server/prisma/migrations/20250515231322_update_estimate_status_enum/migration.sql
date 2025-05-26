/*
  Warnings:

  - You are about to drop the column `jobId` on the `CalendarEvent` table. All the data in the column will be lost.
  - You are about to drop the column `cost` on the `InventoryItem` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `InventoryItem` table. All the data in the column will be lost.
  - You are about to drop the column `description` on the `InventoryItem` table. All the data in the column will be lost.
  - You are about to drop the column `isActive` on the `InventoryItem` table. All the data in the column will be lost.
  - You are about to drop the column `minQuantity` on the `InventoryItem` table. All the data in the column will be lost.
  - You are about to drop the column `sku` on the `InventoryItem` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `InventoryItem` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `Lead` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `Lead` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `Lead` table. All the data in the column will be lost.
  - The `status` column on the `Lead` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `source` column on the `Lead` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - You are about to drop the column `clientId` on the `Notification` table. All the data in the column will be lost.
  - You are about to drop the column `isRead` on the `Notification` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `Notification` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `PricebookItem` table. All the data in the column will be lost.
  - You are about to drop the column `isActive` on the `PricebookItem` table. All the data in the column will be lost.
  - You are about to drop the column `type` on the `PricebookItem` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `PricebookItem` table. All the data in the column will be lost.
  - You are about to drop the `_InvoicePricebookItems` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `_JobPricebookItems` table. If the table is not empty, all the data it contains will be lost.
  - Changed the type of `type` on the `Notification` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- DropForeignKey
ALTER TABLE "CalendarEvent" DROP CONSTRAINT "CalendarEvent_jobId_fkey";

-- DropForeignKey
ALTER TABLE "Notification" DROP CONSTRAINT "Notification_clientId_fkey";

-- DropForeignKey
ALTER TABLE "_InvoicePricebookItems" DROP CONSTRAINT "_InvoicePricebookItems_A_fkey";

-- DropForeignKey
ALTER TABLE "_InvoicePricebookItems" DROP CONSTRAINT "_InvoicePricebookItems_B_fkey";

-- DropForeignKey
ALTER TABLE "_JobPricebookItems" DROP CONSTRAINT "_JobPricebookItems_A_fkey";

-- DropForeignKey
ALTER TABLE "_JobPricebookItems" DROP CONSTRAINT "_JobPricebookItems_B_fkey";

-- DropIndex
DROP INDEX "InventoryItem_companyId_idx";

-- DropIndex
DROP INDEX "InventoryItem_sku_key";

-- DropIndex
DROP INDEX "Lead_companyId_idx";

-- DropIndex
DROP INDEX "Lead_status_idx";

-- DropIndex
DROP INDEX "Notification_companyId_idx";

-- DropIndex
DROP INDEX "Notification_createdAt_idx";

-- DropIndex
DROP INDEX "Notification_type_idx";

-- DropIndex
DROP INDEX "PricebookItem_companyId_idx";

-- AlterTable
ALTER TABLE "CalendarEvent" DROP COLUMN "jobId";

-- AlterTable
ALTER TABLE "InventoryItem" DROP COLUMN "cost",
DROP COLUMN "createdAt",
DROP COLUMN "description",
DROP COLUMN "isActive",
DROP COLUMN "minQuantity",
DROP COLUMN "sku",
DROP COLUMN "updatedAt",
ALTER COLUMN "quantity" DROP DEFAULT;

-- AlterTable
ALTER TABLE "Lead" DROP COLUMN "createdAt",
DROP COLUMN "notes",
DROP COLUMN "updatedAt",
DROP COLUMN "status",
ADD COLUMN     "status" TEXT,
DROP COLUMN "source",
ADD COLUMN     "source" TEXT;

-- AlterTable
ALTER TABLE "Notification" DROP COLUMN "clientId",
DROP COLUMN "isRead",
DROP COLUMN "updatedAt",
DROP COLUMN "type",
ADD COLUMN     "type" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "PricebookItem" DROP COLUMN "createdAt",
DROP COLUMN "isActive",
DROP COLUMN "type",
DROP COLUMN "updatedAt";

-- DropTable
DROP TABLE "_InvoicePricebookItems";

-- DropTable
DROP TABLE "_JobPricebookItems";

-- DropEnum
DROP TYPE "LeadSource";

-- DropEnum
DROP TYPE "LeadStatus";

-- DropEnum
DROP TYPE "NotificationType";
