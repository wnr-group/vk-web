

-- CreateEnum
CREATE TYPE "buyer_status" AS ENUM ('PENDING', 'APPROVED', 'ON_HOLD', 'DEACTIVATED', 'REJECTED');

-- CreateEnum
CREATE TYPE "business_type" AS ENUM ('INTERIOR_FIRM', 'DEALER_RETAILER', 'CONTRACTOR_BUILDER', 'CARPENTER', 'OTHER');

-- CreateEnum
CREATE TYPE "quote_status" AS ENUM ('DRAFT', 'NEW', 'QUOTED', 'WON', 'CLOSED');

-- CreateEnum
CREATE TYPE "reply_channel" AS ENUM ('EMAIL_WHATSAPP', 'EMAIL', 'PHONE');

-- CreateEnum
CREATE TYPE "quote_send_via" AS ENUM ('EMAIL_WHATSAPP', 'EMAIL');

-- AlterTable
ALTER TABLE "attachments" ADD COLUMN     "quote_request_id" TEXT;

-- CreateTable
CREATE TABLE "wholesale_buyers" (
    "id" TEXT NOT NULL,
    "business_name" TEXT NOT NULL,
    "business_type" "business_type" NOT NULL,
    "gstin" TEXT,
    "city_state" TEXT NOT NULL,
    "address" TEXT,
    "interests" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "contact_name" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "note" TEXT,
    "terms_accepted_at" TIMESTAMP(3) NOT NULL,
    "status" "buyer_status" NOT NULL DEFAULT 'PENDING',
    "status_changed_at" TIMESTAMP(3),
    "status_changed_by_id" TEXT,
    "approved_at" TIMESTAMP(3),
    "session_version" INTEGER NOT NULL DEFAULT 0,
    "failed_login_count" INTEGER NOT NULL DEFAULT 0,
    "locked_until" TIMESTAMP(3),
    "last_active_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "wholesale_buyers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quote_requests" (
    "id" TEXT NOT NULL,
    "quote_no" TEXT,
    "buyer_id" TEXT NOT NULL,
    "status" "quote_status" NOT NULL DEFAULT 'DRAFT',
    "buyer_note" TEXT,
    "delivery_location" TEXT,
    "required_by" DATE,
    "reply_channel" "reply_channel" NOT NULL DEFAULT 'EMAIL_WHATSAPP',
    "admin_note" TEXT,
    "valid_until" DATE,
    "send_via" "quote_send_via" NOT NULL DEFAULT 'EMAIL_WHATSAPP',
    "total" INTEGER,
    "sent_at" TIMESTAMP(3),
    "quoted_at" TIMESTAMP(3),
    "quoted_by_id" TEXT,
    "won_at" TIMESTAMP(3),
    "closed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "quote_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quote_items" (
    "id" TEXT NOT NULL,
    "quote_request_id" TEXT NOT NULL,
    "product_id" TEXT,
    "product_name" TEXT NOT NULL,
    "spec" TEXT,
    "moq" INTEGER,
    "unit" TEXT,
    "retail_price" INTEGER,
    "quantity" INTEGER NOT NULL,
    "unit_price" INTEGER,
    "line_total" INTEGER,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quote_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "wholesale_buyers_mobile_key" ON "wholesale_buyers"("mobile");

-- CreateIndex
CREATE UNIQUE INDEX "wholesale_buyers_email_key" ON "wholesale_buyers"("email");

-- CreateIndex
CREATE INDEX "wholesale_buyers_status_created_at_idx" ON "wholesale_buyers"("status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "quote_requests_quote_no_key" ON "quote_requests"("quote_no");

-- CreateIndex
CREATE INDEX "quote_requests_status_sent_at_idx" ON "quote_requests"("status", "sent_at");

-- CreateIndex
CREATE INDEX "quote_requests_buyer_id_status_idx" ON "quote_requests"("buyer_id", "status");

-- CreateIndex
CREATE INDEX "quote_items_product_id_idx" ON "quote_items"("product_id");

-- CreateIndex
CREATE UNIQUE INDEX "quote_items_quote_request_id_product_id_key" ON "quote_items"("quote_request_id", "product_id");

-- CreateIndex
CREATE INDEX "attachments_quote_request_id_idx" ON "attachments"("quote_request_id");

-- CreateIndex
CREATE UNIQUE INDEX "orders_quote_request_id_key" ON "orders"("quote_request_id");

-- CreateIndex
CREATE INDEX "orders_buyer_id_idx" ON "orders"("buyer_id");

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_buyer_id_fkey" FOREIGN KEY ("buyer_id") REFERENCES "wholesale_buyers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_quote_request_id_fkey" FOREIGN KEY ("quote_request_id") REFERENCES "quote_requests"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_quote_request_id_fkey" FOREIGN KEY ("quote_request_id") REFERENCES "quote_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wholesale_buyers" ADD CONSTRAINT "wholesale_buyers_status_changed_by_id_fkey" FOREIGN KEY ("status_changed_by_id") REFERENCES "staff_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_requests" ADD CONSTRAINT "quote_requests_buyer_id_fkey" FOREIGN KEY ("buyer_id") REFERENCES "wholesale_buyers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_requests" ADD CONSTRAINT "quote_requests_quoted_by_id_fkey" FOREIGN KEY ("quoted_by_id") REFERENCES "staff_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_items" ADD CONSTRAINT "quote_items_quote_request_id_fkey" FOREIGN KEY ("quote_request_id") REFERENCES "quote_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_items" ADD CONSTRAINT "quote_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE SET NULL ON UPDATE CASCADE;


CREATE UNIQUE INDEX "quote_requests_one_draft_per_buyer" ON "quote_requests"("buyer_id") WHERE "status" = 'DRAFT';

ALTER TABLE "wholesale_buyers" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "quote_requests" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "quote_items" ENABLE ROW LEVEL SECURITY;
