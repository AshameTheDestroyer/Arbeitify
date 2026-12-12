import assert from "node:assert/strict";
import test from "node:test";
import { assertCanChangeStatus, assertCanEditTaskBody, assertCanMutateSubtask } from "./permissions.ts";

const member = { id: "u1", email: "a@b.c", displayName: "A", isAdmin: false };

test("member edits only own created tasks", () => {
    assert.doesNotThrow(() => assertCanEditTaskBody({ role: "member", user: member, createdByUserId: "u1" }));
    assert.throws(() => assertCanEditTaskBody({ role: "member", user: member, createdByUserId: "u2" }));
});

test("assignee can change status", () => {
    assert.doesNotThrow(() => assertCanChangeStatus({ role: "member", user: member, assigneeIds: ["u1"] }));
    assert.throws(() => assertCanChangeStatus({ role: "member", user: member, assigneeIds: ["u2"] }));
});

test("assignee toggles done only", () => {
    assert.doesNotThrow(() =>
        assertCanMutateSubtask({ role: "member", user: member, createdByUserId: null, assigneeIds: ["u1"], onlyToggleDone: true }),
    );
    assert.throws(() =>
        assertCanMutateSubtask({ role: "member", user: member, createdByUserId: null, assigneeIds: ["u1"], onlyToggleDone: false }),
    );
});
