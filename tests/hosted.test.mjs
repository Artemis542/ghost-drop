import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import worker from "../hosted/worker.js";

test("Hosted demo issues one claim, denies revoked and expired links and enforces quotas", async () => {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync("hosted/drizzle/0000_drops.sql", "utf8"));
  const objects = new Map();
  const tasks = [];
  const env = {
    DB: {
      prepare(sql) {
        const stmt = db.prepare(sql);
        return {
          bind(...args) {
            return {
              first: () => stmt.get(...args),
              run: () => stmt.run(...args),
              all: () => ({ results: stmt.all(...args) }),
            };
          },
        };
      },
    },
    BUCKET: {
      async put(id, bytes) {
        objects.set(id, await new Response(bytes).arrayBuffer());
      },
      async get(id) {
        return objects.has(id) ? new Response(objects.get(id)) : null;
      },
      async delete(id) {
        objects.delete(id);
      },
    },
  };
  const request = (url, owner = "") =>
    worker.fetch(
      new Request("https://example.org/api/" + url, {
        method: "POST",
        headers: {
          "x-ghost-drop": "1",
          "x-owner": owner,
          "content-length": "32",
        },
        body: new Uint8Array(32),
      }),
      env,
      { waitUntil: (x) => tasks.push(x) },
    );
  const create = async () => (await request("create?ttl=5&left=1")).json();
  const a = await create();
  assert.ok(a.id);
  const results = await Promise.all(
    Array.from({ length: 6 }, () => request("claim?id=" + a.id)),
  );
  assert.equal(results.filter((r) => r.ok).length, 1);
  assert.equal(results.filter((r) => r.status === 410).length, 5);
  const b = await create();
  assert.equal((await request("revoke?id=" + b.id, "wrong")).status, 403);
  assert.equal((await request("revoke?id=" + b.id, b.owner)).status, 200);
  assert.equal((await request("claim?id=" + b.id)).status, 410);
  const expired = await create();
  db.exec("UPDATE drops SET expires=0");
  assert.equal((await request("claim?id=" + expired.id)).status, 410);
  await Promise.all(tasks);
  assert.equal(objects.size, 0);
  for (let i = 0; i < 30; i++) assert.ok((await create()).id);
  assert.equal((await request("create?ttl=5&left=1")).status, 429);
  db.close();
});
