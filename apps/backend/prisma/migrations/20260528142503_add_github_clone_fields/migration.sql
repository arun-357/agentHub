-- CreateEnum
CREATE TYPE "CloneStatus" AS ENUM ('NOT_CONNECTED', 'CLONING', 'READY', 'FAILED');

-- AlterTable
ALTER TABLE "repositories" ADD COLUMN     "clonePath" TEXT,
ADD COLUMN     "cloneStatus" "CloneStatus" NOT NULL DEFAULT 'NOT_CONNECTED',
ADD COLUMN     "githubToken" TEXT,
ADD COLUMN     "githubUrl" TEXT;
