# Tasks facade

## Intent

One Nest API for epics/tasks/subtasks across local DB and HTTP remotes, with local overlays for assignees, labels, created-by, and comments. Sprints parent epics (`Epic.sprintId`) on local projects; tasks attach only to epics.

## Boundaries

Browser never calls remotes. Remote JSON contract is documented in `docs/remote-json-contract.md`.

## Flows

`TasksFacadeService` selects local Prisma vs `HttpRemoteClient` from `project.mode`, merges overlays, enforces RBAC and `capabilities.write`.

List endpoints accept `cursor` + `limit` (and task filters) and return `{ items…, page: { next_cursor, has_more } }`. Remotes must use the same page envelope (`docs/remote-json-contract.md`).

## Ownership

`TasksFacadeService`, `OverlayService`, `HttpRemoteClient`, permissions helpers.

## Failure modes

Remote errors → 502. Readonly remote writes → 403 `REMOTE_READONLY`.
