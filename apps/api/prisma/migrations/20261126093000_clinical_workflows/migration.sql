CREATE TABLE staff_messages (
  id UUID PRIMARY KEY, patient_id UUID NOT NULL REFERENCES users(id), sender_id UUID NOT NULL REFERENCES users(id),
  sender_role TEXT NOT NULL, content TEXT NOT NULL, created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX staff_messages_patient_id_created_at_idx ON staff_messages(patient_id,created_at);
ALTER TABLE alerts ADD COLUMN snoozed_until TIMESTAMP(3);
