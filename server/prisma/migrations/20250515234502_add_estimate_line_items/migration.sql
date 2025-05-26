-- CreateTable
CREATE TABLE "EstimateItem" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "quantity" INTEGER NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "tax" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "estimateId" INTEGER NOT NULL,
    "pricebookItemId" INTEGER,

    CONSTRAINT "EstimateItem_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "Estimate" 
    ADD COLUMN "subtotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    ADD COLUMN "tax" DOUBLE PRECISION NOT NULL DEFAULT 0,
    ADD COLUMN "termsAndConditions" TEXT,
    ADD COLUMN "validUntil" TIMESTAMP(3),
    ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AddForeignKey
ALTER TABLE "EstimateItem" ADD CONSTRAINT "EstimateItem_estimateId_fkey" FOREIGN KEY ("estimateId") REFERENCES "Estimate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EstimateItem" ADD CONSTRAINT "EstimateItem_pricebookItemId_fkey" FOREIGN KEY ("pricebookItemId") REFERENCES "PricebookItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;
