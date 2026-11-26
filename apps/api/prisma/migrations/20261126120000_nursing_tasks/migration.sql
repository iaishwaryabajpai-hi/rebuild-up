CREATE TABLE nursing_tasks (
 id uuid PRIMARY KEY, patient_id uuid NOT NULL REFERENCES users(id), creator_id uuid NOT NULL REFERENCES users(id),
 assignee_id uuid NOT NULL REFERENCES users(id), source_type text NOT NULL, source_id uuid NOT NULL,
 room_name text, appointment_at timestamp(3), instructions text NOT NULL, status text NOT NULL DEFAULT 'ASSIGNED', outcome text,
 created_at timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at timestamp(3) NOT NULL,
 CHECK(status IN ('ASSIGNED','ACCEPTED','COMPLETED','CANCELLED'))
);
CREATE INDEX nursing_tasks_assignee_id_status_idx ON nursing_tasks(assignee_id,status);
CREATE INDEX nursing_tasks_creator_id_created_at_idx ON nursing_tasks(creator_id,created_at);
