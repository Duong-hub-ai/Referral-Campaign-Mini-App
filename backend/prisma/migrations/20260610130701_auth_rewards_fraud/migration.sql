-- AlterTable
ALTER TABLE "ReferralVisit" ADD COLUMN "visitorId" TEXT;

-- AlterTable
ALTER TABLE "Reward" ADD COLUMN "approvedAt" DATETIME;
ALTER TABLE "Reward" ADD COLUMN "paidAt" DATETIME;

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'ADMIN',
    "referrerId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "User_referrerId_fkey" FOREIGN KEY ("referrerId") REFERENCES "Referrer" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_referrerId_key" ON "User"("referrerId");

-- CreateIndex
CREATE INDEX "ReferralVisit_campaignId_visitorId_idx" ON "ReferralVisit"("campaignId", "visitorId");
