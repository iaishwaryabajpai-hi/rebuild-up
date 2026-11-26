ALTER TABLE "care_requests"
    ADD COLUMN "preparation_done" TEXT[] DEFAULT ARRAY[]::TEXT[],
    ADD COLUMN "call_method" TEXT,
    ADD COLUMN "call_join_url" TEXT;
