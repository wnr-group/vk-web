-- CreateTable
CREATE TABLE "stories" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "read_minutes" INTEGER NOT NULL DEFAULT 4,
    "excerpt" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "cover_key" TEXT,
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "published_at" TIMESTAMP(3),
    "updated_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "stories_pkey" PRIMARY KEY ("id")
);
-- CreateIndex
CREATE UNIQUE INDEX "stories_slug_key" ON "stories"("slug");
-- CreateIndex
CREATE INDEX "stories_is_published_published_at_idx" ON "stories"("is_published", "published_at");
-- AddForeignKey
ALTER TABLE "stories" ADD CONSTRAINT "stories_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "staff_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "stories" ENABLE ROW LEVEL SECURITY;
