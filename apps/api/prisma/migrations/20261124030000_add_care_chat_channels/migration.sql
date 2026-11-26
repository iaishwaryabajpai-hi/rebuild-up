CREATE TYPE "CareChatChannel" AS ENUM ('DOCTOR', 'CARE_TEAM');

ALTER TABLE "care_requests"
    ADD COLUMN "call_requested_at" TIMESTAMP(3),
    ADD COLUMN "call_preferred_at" TIMESTAMP(3);

ALTER TABLE "care_request_messages"
    ADD COLUMN "channel" "CareChatChannel" NOT NULL DEFAULT 'DOCTOR';

CREATE INDEX "care_request_messages_request_id_channel_created_at_idx"
    ON "care_request_messages"("request_id", "channel", "created_at");
