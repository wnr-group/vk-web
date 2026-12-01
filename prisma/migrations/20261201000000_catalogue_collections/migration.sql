-- Catalogue collections: list price on products and a group on tags.
ALTER TABLE "products" ADD COLUMN "mrp" INTEGER;
ALTER TABLE "tags" ADD COLUMN "group" TEXT NOT NULL DEFAULT '';
CREATE INDEX "tags_group_sort_order_idx" ON "tags"("group", "sort_order");
