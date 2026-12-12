# Project statuses

## Intent

Each project owns an ordered list of workflow statuses. Kanban columns and task status controls are driven by that list, not a global enum.

## Boundaries

- Statuses live only in Arbeitify DB (`project_statuses`), including for HTTP-mode projects (remote task `status` strings must match a local status key when writing).
- Moderators and admins manage statuses; members may change a task’s status among existing keys when permitted by task RBAC.

## Flows

1. Project create seeds default statuses: todo, in_progress, done, blocked.
2. List statuses returns ordered columns for the board.
3. Create / update / delete / reorder mutate the column set; delete refuses when tasks still use the key.
4. Task status patch validates the key against the project’s statuses.

## Ownership

Backend `features/statuses` owns CRUD. Task facade validates keys before local or remote status writes.

## Failure modes

- Unknown status key → 400 VALIDATION.
- Delete last status → 400.
- Delete status still used by tasks → 400 (move tasks first).
- Duplicate keys → 400.
