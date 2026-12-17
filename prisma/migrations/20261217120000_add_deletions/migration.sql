-- CreateTable
CREATE TABLE
    "Deletion" (
        "id" TEXT NOT NULL,
        "type" TEXT NOT NULL,
        "deletedAt" TIMESTAMP(3) NOT NULL,
        "updatedAt" TIMESTAMP(3) NOT NULL,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "userId" TEXT NOT NULL,
        CONSTRAINT "Deletion_pkey" PRIMARY KEY ("id")
    );

-- CreateIndex
CREATE INDEX "Deletion_userId_idx" ON "Deletion" ("userId");

-- AddForeignKey
ALTER TABLE "Deletion" ADD CONSTRAINT "Deletion_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE;