ALTER TABLE "users" ADD COLUMN "username" TEXT, ADD COLUMN "google_subject" TEXT;

CREATE UNIQUE INDEX "users_username_key" ON "users"("username");
CREATE UNIQUE INDEX "users_google_subject_key" ON "users"("google_subject");
