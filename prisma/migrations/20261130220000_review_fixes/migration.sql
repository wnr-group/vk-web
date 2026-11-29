-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "invoice_seller" JSONB;
-- AlterTable
ALTER TABLE "quote_requests" ADD COLUMN     "prices_sent_at" TIMESTAMP(3);
