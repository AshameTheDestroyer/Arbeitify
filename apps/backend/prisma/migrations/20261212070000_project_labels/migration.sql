CREATE TABLE "project_labels" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "project_labels_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "task_labels" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "label_id" TEXT NOT NULL,
    "task_ref" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "task_labels_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "project_labels_project_id_name_key" ON "project_labels"("project_id", "name");
CREATE INDEX "project_labels_project_id_position_idx" ON "project_labels"("project_id", "position");
CREATE UNIQUE INDEX "task_labels_project_id_label_id_task_ref_key" ON "task_labels"("project_id", "label_id", "task_ref");
CREATE INDEX "task_labels_project_id_task_ref_idx" ON "task_labels"("project_id", "task_ref");

ALTER TABLE "project_labels" ADD CONSTRAINT "project_labels_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "task_labels" ADD CONSTRAINT "task_labels_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "task_labels" ADD CONSTRAINT "task_labels_label_id_fkey" FOREIGN KEY ("label_id") REFERENCES "project_labels"("id") ON DELETE CASCADE ON UPDATE CASCADE;
