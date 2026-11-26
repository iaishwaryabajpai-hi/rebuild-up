ALTER TABLE tasks ADD COLUMN tracking_id uuid NOT NULL DEFAULT gen_random_uuid(), ADD COLUMN goal_metric text;
CREATE TABLE task_completion_days (
  tracking_id uuid NOT NULL,
  clinic_day date NOT NULL,
  task_id uuid NOT NULL REFERENCES tasks(id),
  PRIMARY KEY (tracking_id, clinic_day)
);
INSERT INTO task_completion_days
SELECT tracking_id, (completed_at + interval '5 hours 30 minutes')::date, id
FROM tasks WHERE status='COMPLETED' AND completed_at IS NOT NULL;

CREATE FUNCTION record_task_completion_day() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status='COMPLETED' AND NEW.completed_at IS NOT NULL THEN
    INSERT INTO task_completion_days VALUES (
      NEW.tracking_id, (NEW.completed_at + interval '5 hours 30 minutes')::date, NEW.id
    ) ON CONFLICT DO NOTHING;
  ELSIF TG_OP='UPDATE' AND OLD.status='COMPLETED' THEN
    DELETE FROM task_completion_days WHERE tracking_id=NEW.tracking_id
      AND clinic_day=(now() AT TIME ZONE 'Asia/Kolkata')::date;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER track_task_completion AFTER INSERT OR UPDATE OF status,completed_at ON tasks
FOR EACH ROW EXECUTE FUNCTION record_task_completion_day();
