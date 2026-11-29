-- CreateEnum
CREATE TYPE "work_status" AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED');

-- CreateEnum
CREATE TYPE "work_priority" AS ENUM ('HIGH', 'NORMAL', 'LOW');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "order_event_type" ADD VALUE 'WORK_ALLOCATED';
ALTER TYPE "order_event_type" ADD VALUE 'WORK_UPDATED';
ALTER TYPE "order_event_type" ADD VALUE 'WORK_REMOVED';

-- AlterTable
ALTER TABLE "attachments" ADD COLUMN     "work_item_id" TEXT,
ADD COLUMN     "work_update_id" TEXT;

-- CreateTable
CREATE TABLE "work_items" (
    "id" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "assignee_id" TEXT NOT NULL,
    "priority" "work_priority" NOT NULL DEFAULT 'NORMAL',
    "due_date" DATE,
    "status" "work_status" NOT NULL DEFAULT 'NOT_STARTED',
    "instructions" TEXT,
    "allocated_by_id" TEXT,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "work_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "work_updates" (
    "id" TEXT NOT NULL,
    "work_item_id" TEXT NOT NULL,
    "status" "work_status" NOT NULL,
    "note" TEXT,
    "author_id" TEXT,
    "author_name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "work_updates_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "work_items_assignee_id_status_idx" ON "work_items"("assignee_id", "status");

-- CreateIndex
CREATE INDEX "work_items_order_id_idx" ON "work_items"("order_id");

-- CreateIndex
CREATE INDEX "work_items_status_due_date_idx" ON "work_items"("status", "due_date");

-- CreateIndex
CREATE INDEX "work_updates_work_item_id_created_at_idx" ON "work_updates"("work_item_id", "created_at");

-- CreateIndex
CREATE INDEX "attachments_work_item_id_idx" ON "attachments"("work_item_id");

-- CreateIndex
CREATE INDEX "attachments_work_update_id_idx" ON "attachments"("work_update_id");

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_work_item_id_fkey" FOREIGN KEY ("work_item_id") REFERENCES "work_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_work_update_id_fkey" FOREIGN KEY ("work_update_id") REFERENCES "work_updates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_items" ADD CONSTRAINT "work_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_items" ADD CONSTRAINT "work_items_assignee_id_fkey" FOREIGN KEY ("assignee_id") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_items" ADD CONSTRAINT "work_items_allocated_by_id_fkey" FOREIGN KEY ("allocated_by_id") REFERENCES "staff_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_updates" ADD CONSTRAINT "work_updates_work_item_id_fkey" FOREIGN KEY ("work_item_id") REFERENCES "work_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;


ALTER TABLE "work_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "work_updates" ENABLE ROW LEVEL SECURITY;
