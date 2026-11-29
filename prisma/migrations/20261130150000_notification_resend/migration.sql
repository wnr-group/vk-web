ALTER TABLE "notification_logs" ADD COLUMN     "body_html" TEXT,
ADD COLUMN     "body_text" TEXT,
ADD COLUMN     "resent_at" TIMESTAMP(3);

CREATE INDEX "notification_logs_status_created_at_idx" ON "notification_logs"("status", "created_at");
