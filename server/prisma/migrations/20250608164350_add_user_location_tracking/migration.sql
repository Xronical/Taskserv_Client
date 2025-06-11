/*
  Warnings:

  - You are about to drop the `InventoryItem` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `InventoryLocation` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `InventoryStock` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `InventoryUsage` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `RestockRequest` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "InventoryItem" DROP CONSTRAINT "InventoryItem_companyId_fkey";

-- DropForeignKey
ALTER TABLE "InventoryItem" DROP CONSTRAINT "InventoryItem_pricebookItemId_fkey";

-- DropForeignKey
ALTER TABLE "InventoryStock" DROP CONSTRAINT "InventoryStock_itemId_fkey";

-- DropForeignKey
ALTER TABLE "InventoryStock" DROP CONSTRAINT "InventoryStock_locationId_fkey";

-- DropForeignKey
ALTER TABLE "InventoryUsage" DROP CONSTRAINT "InventoryUsage_itemId_fkey";

-- DropForeignKey
ALTER TABLE "RestockRequest" DROP CONSTRAINT "RestockRequest_itemId_fkey";

-- DropForeignKey
ALTER TABLE "RestockRequest" DROP CONSTRAINT "RestockRequest_locationId_fkey";

-- DropForeignKey
ALTER TABLE "RestockRequest" DROP CONSTRAINT "RestockRequest_requesterId_fkey";

-- DropTable
DROP TABLE "InventoryItem";

-- DropTable
DROP TABLE "InventoryLocation";

-- DropTable
DROP TABLE "InventoryStock";

-- DropTable
DROP TABLE "InventoryUsage";

-- DropTable
DROP TABLE "RestockRequest";

-- DropEnum
DROP TYPE "RestockRequestStatus";

-- CreateTable
CREATE TABLE "UserLocation" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "accuracy" DOUBLE PRECISION,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deviceId" TEXT,
    "batteryLevel" DOUBLE PRECISION,
    "isMoving" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "UserLocation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UserLocation_userId_idx" ON "UserLocation"("userId");

-- CreateIndex
CREATE INDEX "UserLocation_timestamp_idx" ON "UserLocation"("timestamp");

-- AddForeignKey
ALTER TABLE "UserLocation" ADD CONSTRAINT "UserLocation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
