ALTER TABLE "User" ADD COLUMN "mustChangePassword" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "BootstrapState" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BootstrapState_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "BootstrapState_userId_key" UNIQUE ("userId")
);

ALTER TABLE "BootstrapState" ADD CONSTRAINT "BootstrapState_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
