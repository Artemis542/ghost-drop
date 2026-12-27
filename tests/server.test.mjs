import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
test("Atomic claim, policy checks and revocation", async (t) => {
  const child = spawn(process.execPath, ["server.mjs"], {
    env: { ...process.env, PORT: "0", HOST: "127.0.0.1" },
  });
  t.after(() => child.kill());
  const port = String((await once(child.stdout, "data"))[0])
    .trim()
    .split(" ")
    .pop();
  const api = (path, body, owner = "") =>
    fetch("http://127.0.0.1:" + port + "/api/" + path, {
      method: "POST",
      headers: { "x-ghost-drop": "1", "x-owner": owner },
      body,
    });
  const blob = randomBytes(1500);
  assert.equal((await api("create?ttl=22&left=3", blob)).status, 400);
  const { id } = await (await api("create?ttl=5&left=1", blob)).json();
  const replies = await Promise.all(
    Array.from({ length: 6 }, () => api("claim?id=" + id)),
  );
  assert.equal(replies.filter((r) => r.ok).length, 1);
  assert.equal(replies.filter((r) => r.status === 410).length, 5);
  assert.deepEqual(
    Buffer.from(await replies.find((r) => r.ok).arrayBuffer()),
    blob,
  );
  const d = await (await api("create?ttl=15&left=3", blob)).json();
  assert.equal((await api("revoke?id=" + d.id, null, "other")).status, 403);
  assert.equal((await api("revoke?id=" + d.id, null, d.owner)).status, 200);
  assert.equal((await api("claim?id=" + d.id)).status, 410);
});
