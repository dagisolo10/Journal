-- DropIndex
DROP INDEX "User_username_key";

-- AlterTable
ALTER TABLE "User"
RENAME COLUMN "username" TO "name";

ALTER TABLE "User"
ADD COLUMN "preferences" JSONB,
ADD COLUMN "preferencesUpdatedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE
    "Goal" (
        "id" TEXT NOT NULL,
        "title" TEXT NOT NULL,
        "description" TEXT,
        "targetDate" TIMESTAMP(3),
        "deletedAt" TIMESTAMP(3),
        "accomplishedAt" TIMESTAMP(3),
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL,
        "userId" TEXT NOT NULL,
        CONSTRAINT "Goal_pkey" PRIMARY KEY ("id")
    );

-- CreateTable
CREATE TABLE
    "Accomplishment" (
        "id" TEXT NOT NULL,
        "title" TEXT NOT NULL,
        "description" TEXT,
        "deletedAt" TIMESTAMP(3),
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL,
        "userId" TEXT NOT NULL,
        "goalId" TEXT NOT NULL,
        CONSTRAINT "Accomplishment_pkey" PRIMARY KEY ("id")
    );

-- CreateTable
CREATE TABLE
    "Entry" (
        "id" TEXT NOT NULL,
        "title" TEXT,
        "content" TEXT NOT NULL,
        "deletedAt" TIMESTAMP(3),
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL,
        "userId" TEXT NOT NULL,
        CONSTRAINT "Entry_pkey" PRIMARY KEY ("id")
    );

-- CreateIndex
CREATE INDEX "Goal_userId_idx" ON "Goal" ("userId");

-- CreateIndex
CREATE INDEX "Accomplishment_userId_idx" ON "Accomplishment" ("userId");

-- CreateIndex
CREATE INDEX "Accomplishment_goalId_idx" ON "Accomplishment" ("goalId");

-- CreateIndex
CREATE INDEX "Entry_userId_idx" ON "Entry" ("userId");

-- AddForeignKey
ALTER TABLE "Goal" ADD CONSTRAINT "Goal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Accomplishment" ADD CONSTRAINT "Accomplishment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Accomplishment" ADD CONSTRAINT "Accomplishment_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "Goal" ("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Entry" ADD CONSTRAINT "Entry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE;
