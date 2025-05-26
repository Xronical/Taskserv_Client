/*
  Warnings:

  - You are about to drop the column `subtotal` on the `Estimate` table. All the data in the column will be lost.
  - You are about to drop the column `tax` on the `Estimate` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Client" ADD COLUMN     "city" TEXT,
ADD COLUMN     "country" TEXT,
ADD COLUMN     "state" TEXT,
ADD COLUMN     "unit" TEXT,
ADD COLUMN     "zipCode" TEXT,
ALTER COLUMN "updatedAt" SET DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "Estimate" DROP COLUMN "subtotal",
DROP COLUMN "tax";
