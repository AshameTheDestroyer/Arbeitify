# Project board

## Intent

Jira-like board: ordered status columns, drag-to-status, issue drawer, and moderator-managed workflow statuses — all within Ink Bound chrome.

## Boundaries

- Columns come from `GET /v1/projects/:id/statuses`.
- Task cards never invent status keys; moves call status patch after optimistic UI.
- Native `<select>` / bare file inputs / bare anchors are forbidden on this surface; use `@arbeitify/ui` Select, FileButton, and `PlainLink`.

## Flows

1. Load project + statuses + tasks → render kanban.
2. Drag card onto column → patch status.
3. Open card → modal for assignees, epic, subtasks, attachments, comments. Sprint filter uses each task’s epic.sprint_id.
4. Manage statuses → add/edit/delete with color swatches.

## Ownership

Frontend `features/tasks`. Status persistence is backend `features/statuses`.

## Failure modes

- Status delete blocked when tasks still use the key → show API message.
- Remote readonly → drag/create/upload disabled, columns still visible.
