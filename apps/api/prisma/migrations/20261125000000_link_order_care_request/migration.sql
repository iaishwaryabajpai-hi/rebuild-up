BEGIN;

ALTER TABLE "orders" ADD COLUMN "care_request_id" UUID;

-- Match historical program orders by patient and the recorded gateway order.
WITH matches AS (
  SELECT o.id AS order_id, r.id AS request_id
  FROM "orders" o
  JOIN "care_requests" r ON r.patient_id = o.patient_id
  WHERE o.is_prescription_order AND r.submitted_at IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM "payments" p
      WHERE p.order_id = o.id AND p.gateway = 'RAZORPAY'
        AND p.razorpay_order_id = r.intake ->> 'gatewayOrderId'
    )
), unambiguous AS (
  SELECT order_id, request_id
  FROM matches
  WHERE request_id IN (SELECT request_id FROM matches GROUP BY request_id HAVING COUNT(*) = 1)
)
UPDATE "orders" o SET "care_request_id" = m.request_id
FROM unambiguous m WHERE o.id = m.order_id;

CREATE UNIQUE INDEX "orders_care_request_id_key" ON "orders"("care_request_id");
ALTER TABLE "orders" ADD CONSTRAINT "orders_care_request_id_fkey"
  FOREIGN KEY ("care_request_id") REFERENCES "care_requests"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

COMMIT;
