-- AlterTable
ALTER TABLE "products" ADD COLUMN     "archived_at" TIMESTAMP(3),
ADD COLUMN     "gst_rate_pct" DECIMAL(5,2),
ADD COLUMN     "hsn_code" TEXT,
ADD COLUMN     "weight_kg" DECIMAL(8,2);

-- CreateIndex
CREATE INDEX "products_archived_at_idx" ON "products"("archived_at");
