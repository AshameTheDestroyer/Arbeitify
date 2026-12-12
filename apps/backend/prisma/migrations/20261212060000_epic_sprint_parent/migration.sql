ALTER TABLE "epics" ADD COLUMN "sprint_id" TEXT;

CREATE INDEX "epics_sprint_id_idx" ON "epics"("sprint_id");

UPDATE "epics" e
SET "sprint_id" = sub.sprint_id
FROM (
  SELECT t.epic_id AS epic_id, MIN(st.sprint_id) AS sprint_id
  FROM "sprint_tasks" st
  INNER JOIN "tasks" t ON t.id = st.task_ref
  WHERE t.epic_id IS NOT NULL
  GROUP BY t.epic_id
  HAVING COUNT(DISTINCT st.sprint_id) = 1
) AS sub
WHERE e.id = sub.epic_id;

ALTER TABLE "epics" ADD CONSTRAINT "epics_sprint_id_fkey" FOREIGN KEY ("sprint_id") REFERENCES "sprints"("id") ON DELETE SET NULL ON UPDATE CASCADE;

DROP TABLE IF EXISTS "sprint_tasks";
