# Arbeitify remote JSON contract

HTTP projects (`mode: "http"`) proxy a remote base URL for epics and tasks. Arbeitify never exposes its users to the remote.

## Local overlays (not remote)

These live only in Arbeitify and are merged onto remote task ids (`task_ref`) after each remote fetch:

| Concern | Notes |
| --- | --- |
| Membership / RBAC | Project members and roles |
| Assignees | `assignee_ids` on tasks |
| Labels | Project label catalog + `label_ids` on tasks |
| Created-by | `created_by_user_id` via task origins |
| Comments | Threaded on `task_ref` |
| Sprints / periods | Local only; remote epics always surface `sprint_id: null` |
| Project statuses | Status column catalog is local; remote task `status` is a string key that must match a project status |

Do **not** send `assignee_ids`, `label_ids`, `sprint_ids`, `created_by_user_id`, or comments in remote payloads. Arbeitify ignores them on the wire and stores its own overlays.

## Base URL and auth

Configured per project:

- `http_base_url` — absolute base; paths below are resolved relative to it
- `http_auth_type`: `none` | `bearer` | `api_key`
- `http_auth_token` — bearer token or API key value
- `http_auth_header` — header name when `api_key` (default `X-Api-Key`)

Every remote request sends `Accept: application/json`. JSON write bodies also send `Content-Type: application/json`.

## Pagination

All remote **list** endpoints are cursor-paginated.

### Query

| Param | Required | Notes |
| --- | --- | --- |
| `cursor` | no | Opaque string from a previous `page.next_cursor`. Omit on the first page. |
| `limit` | no | Page size. Arbeitify sends `1…100` (default `40`). |

### Response envelope

Every list response **must** include a `page` object next to the resource array:

```json
{
  "tasks": [ /* … */ ],
  "page": {
    "next_cursor": "opaque-or-null",
    "has_more": false
  }
}
```

| Field | Required | Notes |
| --- | --- | --- |
| `page.next_cursor` | yes | `string` when more rows exist; otherwise `null` |
| `page.has_more` | yes | `true` iff another page is available |

Bare arrays (without `page`) are **not** accepted.

Repeatable filter query params (when supported) may appear multiple times, e.g. `epic_id=a&epic_id=none`. The sentinel value `none` means “unassigned / empty” for that dimension.

## Capabilities

`GET {base}/capabilities`

```json
{ "read": true, "write": false }
```

- `read` must be `true` for the project to load remote data.
- `write` defaults to `false` when omitted. When `false`, Arbeitify rejects mutating remote calls with `403` (`REMOTE_READONLY`).
- When `write` is `true`, Arbeitify may call the write endpoints below.

## Epics

### List

`GET {base}/epics?cursor=&limit=`

```json
{
  "epics": [{ "id": "01", "title": "Auth", "description": "…" }],
  "page": { "next_cursor": null, "has_more": false }
}
```

Fields:

| Field | Required | Notes |
| --- | --- | --- |
| `id` | yes | Opaque string |
| `title` | yes | |
| `description` | no | string or `null` |

Arbeitify maps listed epics to `{ id, title, description, sprint_id: null }`. Remote epic update/delete is not supported.

### Create (write)

`POST {base}/epics`

```json
{ "title": "Auth", "description": "optional" }
```

Response: `{ "epic": { "id", "title", "description?" } }` or the epic object itself. Arbeitify does not send `sprint_id` to the remote.

## Tasks

### List

`GET {base}/tasks?cursor=&limit=&status=&q=&epic_id=`

Optional filters Arbeitify may forward:

| Param | Notes |
| --- | --- |
| `status` | Single status key (board column paging) |
| `q` | Free-text search over title/summary |
| `epic_id` | Repeatable; may include `none` |

```json
{
  "tasks": [ /* Task */ ],
  "page": { "next_cursor": "…", "has_more": true }
}
```

Assignee / label / sprint filters are Arbeitify overlays and are applied after the remote page is fetched.

### Get one

`GET {base}/tasks/:id`

```json
{ "task": { /* Task */ } }
```

or the Task object itself.

### Create (write)

`POST {base}/tasks`

Body (Arbeitify sends):

```json
{
  "title": "Auth Core",
  "summary": "optional",
  "status": "todo",
  "priority": "Medium",
  "epic_id": null,
  "subtasks": [{ "id": "st_0", "text": "…", "done": false }]
}
```

Response: `{ "task": Task }` or Task. After create, Arbeitify records a local origin for `created_by_user_id`.

### Update (write)

`PATCH {base}/tasks/:id`

Partial body. Arbeitify uses this for field edits, status changes (`{ "status": "…" }`), and subtask replacement (`{ "subtasks": […] }`).

Response: `{ "task": Task }` or Task.

Remote task delete is not supported.

### Task shape

```json
{
  "id": "ATH-001",
  "title": "Auth Core",
  "summary": "optional or null",
  "status": "todo",
  "priority": "High",
  "epic_id": "01",
  "depends_on": [],
  "subtasks": [{ "id": "s1", "text": "…", "done": false }],
  "attachments": [
    {
      "id": "a1",
      "url": "https://…",
      "filename": "shot.png",
      "mime_type": "image/png",
      "size": 123
    }
  ]
}
```

| Field | Required | Notes |
| --- | --- | --- |
| `id` | yes | Opaque string; used as Arbeitify `task_ref` |
| `title` | yes | |
| `summary` | no | string or `null` |
| `status` | yes | Non-empty string ≤ 64 chars; should match a local project status `key` |
| `priority` | yes | `High` \| `Medium` \| `Low` |
| `epic_id` | no | string or `null` |
| `depends_on` | no | array of task ids; defaults to `[]` |
| `subtasks` | no | defaults to `[]` |
| `attachments` | no | defaults to `[]`; `size` optional |

Status is **not** limited to a fixed enum on the remote. The Arbeitify project’s status catalog (settings) is the source of truth for board columns; unknown keys fail validation on write from Arbeitify.

## Attachments (write)

- `POST {base}/tasks/:id/attachments` — `multipart/form-data` with file field `file`
- `DELETE {base}/tasks/:id/attachments/:attachmentId`

On success, `POST` may return `{ "attachment": … }`. Arbeitify treats non-2xx as remote errors (`502`).

For **local** projects, attachments are stored by Arbeitify (MinIO) and served under `/v1/projects/:projectId/tasks/:taskId/attachments/...`. Remotes own their own URLs in the task `attachments` array.

## Errors Arbeitify surfaces

| Situation | Client sees |
| --- | --- |
| Remote non-2xx | `502` remote error |
| Capabilities `write: false` on mutate | `403` `REMOTE_READONLY` |
| Unsupported remote mutate (e.g. delete task/epic, update epic) | `403` |

## Consumer checklist

1. Implement `GET capabilities`, paginated `GET epics`, paginated `GET tasks`, `GET tasks/:id`.
2. List responses must include `{ resource_array, page: { next_cursor, has_more } }`.
3. If writable: `POST epics`, `POST/PATCH tasks`, attachment upload/delete as needed.
4. Keep task `id` stable; overlays key off it.
5. Omit user/assignee/label/sprint fields from remote JSON.
6. Use status strings that the Arbeitify project will configure as status keys.
