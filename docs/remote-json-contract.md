# Arbeitify remote JSON contract

HTTP projects proxy a remote base URL. Arbeitify stores membership, assignees, created-by, comments, and sprints locally. The remote must not know Arbeitify users.

## Capabilities

`GET {base}/capabilities`

```json
{ "read": true, "write": false }
```

When `write` is true, Arbeitify expects epic/task/subtask/status/attachment mutations.

## Epics

- `GET {base}/epics` → `{ "epics": [{ "id", "title", "description?" }] }`
- `POST {base}/epics` (write) → body `{ "title", "description?" }`

## Tasks

- `GET {base}/tasks` → `{ "tasks": [Task] }`
- `GET {base}/tasks/:id` → `{ "task": Task }` or Task
- `POST {base}/tasks` / `PATCH {base}/tasks/:id` (write)

Task shape:

```json
{
  "id": "ATH-001",
  "title": "Auth Core",
  "summary": "...",
  "status": "todo",
  "priority": "High",
  "epic_id": "01",
  "depends_on": [],
  "subtasks": [{ "id": "s1", "text": "...", "done": false }],
  "attachments": [{ "id": "a1", "url": "https://...", "filename": "shot.png", "mime_type": "image/png", "size": 123 }]
}
```

Status: `todo` | `in_progress` | `done` | `blocked`. Priority: `High` | `Medium` | `Low`.

## Attachments (write)

- `POST {base}/tasks/:id/attachments` multipart field `file`
- `DELETE {base}/tasks/:id/attachments/:attachmentId`

## Auth to remote

Configured per project: `none`, `bearer`, or `api_key` (+ optional header name).
