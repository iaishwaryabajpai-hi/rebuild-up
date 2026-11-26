ALTER TYPE "RefundStatus" ADD VALUE 'REQUESTED';
ALTER TYPE "RefundStatus" ADD VALUE 'PROCESSING';

ALTER TABLE "care_requests"
  ADD COLUMN "daily_room" TEXT,
  ADD COLUMN "remind_email" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "remind_sms" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "care_attachments" (
  "id" UUID NOT NULL,
  "request_id" UUID NOT NULL,
  "filename" TEXT NOT NULL,
  "mime_type" TEXT NOT NULL,
  "size_bytes" INTEGER NOT NULL,
  "encrypted" BYTEA NOT NULL,
  "iv" BYTEA NOT NULL,
  "tag" BYTEA NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewed_at" TIMESTAMP(3),
  CONSTRAINT "care_attachments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "care_attachments_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "care_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "care_attachments_request_id_created_at_idx" ON "care_attachments"("request_id", "created_at");
