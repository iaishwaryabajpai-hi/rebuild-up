CREATE TABLE lab_requisitions (
 id uuid PRIMARY KEY, patient_id uuid NOT NULL REFERENCES users(id), clinician_id uuid NOT NULL REFERENCES users(id),
 test_name text NOT NULL, clinical_reason text NOT NULL, remote_id text, created_at timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, sent_at timestamp(3)
);
CREATE INDEX lab_requisitions_patient_id_created_at_idx ON lab_requisitions(patient_id,created_at);
