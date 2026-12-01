CREATE TABLE "doctor_cover" (
    "doctor_id" UUID PRIMARY KEY REFERENCES "doctors"("id") ON DELETE CASCADE,
    "replacement_id" UUID NOT NULL REFERENCES "doctors"("id") ON DELETE CASCADE,
    "starts_at" TIMESTAMP(3) NOT NULL,
    "ends_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "doctor_cover_valid" CHECK ("doctor_id" <> "replacement_id" AND "ends_at" > "starts_at")
);
