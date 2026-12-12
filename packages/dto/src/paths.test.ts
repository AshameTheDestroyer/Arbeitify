import assert from "node:assert/strict";
import test from "node:test";
import { apiPaths } from "./paths.ts";

test("apiPaths keep versioned project routes", () => {
    assert.equal(apiPaths.projects, "/v1/projects");
    assert.equal(apiPaths.task("p1", "t1"), "/v1/projects/p1/tasks/t1");
    assert.equal(apiPaths.sprints("p1"), "/v1/projects/p1/sprints");
});
