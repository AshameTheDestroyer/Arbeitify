# Auth

## Intent

Email/password sessions with opaque cookies; bootstrap admin from env; first registered user becomes admin if none exist.

## Boundaries

Nest owns HTTP + Prisma. Password hashing lives in `@arbeitify/lib`.

## Flows

Register → session cookie. Login → session cookie. Me requires AuthGuard. Logout clears session.

## Ownership

`AuthService`, `AuthGuard`, `AuthController`.

## Failure modes

Invalid credentials → 401. Missing session → 401.
