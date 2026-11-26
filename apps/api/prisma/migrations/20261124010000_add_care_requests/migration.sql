-- CreateTable
CREATE TABLE "care_requests" (
    "id" UUID NOT NULL,
    "patient_id" UUID NOT NULL,
    "clinician_id" UUID,
    "basic" JSONB NOT NULL,
    "plan" TEXT,
    "intake" JSONB,
    "submitted_at" TIMESTAMP(3),
    "scheduled_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "care_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "care_request_messages" (
    "id" UUID NOT NULL,
    "request_id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "text" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "care_request_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "care_requests_patient_id_key" ON "care_requests"("patient_id");

-- CreateIndex
CREATE INDEX "care_requests_clinician_id_submitted_at_idx" ON "care_requests"("clinician_id", "submitted_at");

-- CreateIndex
CREATE INDEX "care_request_messages_request_id_created_at_idx" ON "care_request_messages"("request_id", "created_at");

-- AddForeignKey
ALTER TABLE "care_requests" ADD CONSTRAINT "care_requests_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "care_requests" ADD CONSTRAINT "care_requests_clinician_id_fkey" FOREIGN KEY ("clinician_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "care_request_messages" ADD CONSTRAINT "care_request_messages_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "care_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "care_request_messages" ADD CONSTRAINT "care_request_messages_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

