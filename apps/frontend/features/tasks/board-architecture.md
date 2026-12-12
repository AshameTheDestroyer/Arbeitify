# Project board

## Intent

Jira-like board: ordered status columns, drag-to-status, issue drawer, and moderator-managed workflow statuses — all within Ink Bound chrome.

## Boundaries

- Columns come from `GET /v1/projects/:id/statuses`.
- Task cards never invent status keys; moves call status patch after optimistic UI.
- Native `<select>` / bare file inputs / bare anchors are forbidden on this surface; use `@arbeitify/ui` Select, FileButton, and `PlainLink`.

## Flows

1. Load project + statuses; fetch first task page per status (filters as query params) → render kanban.
2. Board view toggle: all tasks | swimlanes by epic | swimlanes by sprint→epic (status columns inside each lane).
3. Filters + grouping live in the URL (`q`, `epic`, `sprint`, `label`, `assignee`, `view`); column/lane fold state persists in `localStorage` per project.
4. Column sentinel loads the next page when scrolled into view (all-tasks view); grouped views keep paging until filled.
5. Drag card onto column → patch/reorder status.
6. Open card → modal for assignees, epic, subtasks, attachments, paginated comments. Sprint filter uses each task’s epic.sprint_id.
7. Manage statuses → add/edit/delete with color swatches.

## Ownership

Frontend `features/tasks`. Status persistence is backend `features/statuses`.

## Failure modes

- Status delete blocked when tasks still use the key → show API message.
- Remote readonly → drag/create/upload disabled, columns still visible.
