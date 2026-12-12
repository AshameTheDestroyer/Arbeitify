import assert from "node:assert/strict";
import test from "node:test";
import { hashPassword, verifyPassword } from "@arbeitify/lib";

test("password helpers work for auth flows", async () => {
    const hash = await hashPassword("password123");
    assert.equal(await verifyPassword("password123", hash), true);
    assert.equal(await verifyPassword("nope", hash), false);
});
