ALTER TABLE "tasks" ADD COLUMN "position" INTEGER NOT NULL DEFAULT 0;

CREATE INDEX "tasks_project_id_status_position_idx" ON "tasks"("project_id", "status", "position");

WITH ranked AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY project_id, status ORDER BY created_at ASC) - 1 AS pos
  FROM "tasks"
)
UPDATE "tasks" t
SET "position" = ranked.pos
FROM ranked
WHERE t.id = ranked.id;
