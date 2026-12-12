CREATE TABLE "project_statuses" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "is_done" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "project_statuses_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "project_statuses_project_id_key_key" ON "project_statuses"("project_id", "key");
CREATE INDEX "project_statuses_project_id_position_idx" ON "project_statuses"("project_id", "position");

ALTER TABLE "project_statuses" ADD CONSTRAINT "project_statuses_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "project_statuses" ("id", "project_id", "key", "name", "color", "position", "is_done", "created_at", "updated_at")
SELECT
    'sts_' || p.id || '_todo',
    p.id,
    'todo',
    'To do',
    '#5A5044',
    0,
    false,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "projects" p;

INSERT INTO "project_statuses" ("id", "project_id", "key", "name", "color", "position", "is_done", "created_at", "updated_at")
SELECT
    'sts_' || p.id || '_in_progress',
    p.id,
    'in_progress',
    'In progress',
    '#039BE5',
    1,
    false,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "projects" p;

INSERT INTO "project_statuses" ("id", "project_id", "key", "name", "color", "position", "is_done", "created_at", "updated_at")
SELECT
    'sts_' || p.id || '_done',
    p.id,
    'done',
    'Done',
    '#43A047',
    2,
    true,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "projects" p;

INSERT INTO "project_statuses" ("id", "project_id", "key", "name", "color", "position", "is_done", "created_at", "updated_at")
SELECT
    'sts_' || p.id || '_blocked',
    p.id,
    'blocked',
    'Blocked',
    '#E53935',
    3,
    false,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "projects" p;
