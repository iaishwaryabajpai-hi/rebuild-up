CREATE TABLE visit_drafts (
  visit_id uuid PRIMARY KEY REFERENCES visits(id) ON DELETE CASCADE,
  revision integer NOT NULL DEFAULT 1,
  fields jsonb NOT NULL
);
