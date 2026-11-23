-- CreateTable
CREATE TABLE "external_id_maps" (
    "id" UUID NOT NULL,
    "internal_id" UUID NOT NULL,
    "internal_type" TEXT NOT NULL,
    "external_system" TEXT NOT NULL,
    "external_id" TEXT NOT NULL,
    "external_type" TEXT NOT NULL,
    "sync_status" TEXT NOT NULL DEFAULT 'SYNCED',
    "error_message" TEXT,
    "synced_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "external_id_maps_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "external_id_maps_external_system_external_id_idx" ON "external_id_maps"("external_system", "external_id");

-- CreateIndex
CREATE INDEX "external_id_maps_sync_status_idx" ON "external_id_maps"("sync_status");

-- CreateIndex
CREATE UNIQUE INDEX "external_id_maps_internal_id_external_system_external_type_key" ON "external_id_maps"("internal_id", "external_system", "external_type");
