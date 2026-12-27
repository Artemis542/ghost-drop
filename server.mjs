// Single-process development server. The only stored payload is authenticated ciphertext.
import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
const html = readFileSync(new URL("dist/index.html", import.meta.url));
const store = new Map(),
  token = () => randomBytes(24).toString("base64url");
const max = 25100000;
function sweep() {
  for (const [id, item] of store)
    if (item.expires <= Date.now()) store.delete(id);
}
setInterval(sweep, 15000).unref();
let uploads = 0,
  windowEnd = 0;
const app = createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost"),
    params = url.searchParams;
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'",
  );
  function json(obj, status = 200) {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(obj));
  }
  if (req.method === "GET" && url.pathname === "/") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
    return;
  }
  if (req.headers["x-ghost-drop"] !== "1" || req.method !== "POST")
    return json({}, 403);
  sweep();
  if (url.pathname === "/api/create") {
    const ttl = Number(params.get("ttl")),
      left = Number(params.get("left")),
      size = Number(req.headers["content-length"]);
    if (
      ![5, 15, 60, 1440].includes(ttl) ||
      ![1, 3, 5, 10].includes(left) ||
      !(size >= 28 && size <= max)
    )
      return json({}, 400);
    if (Date.now() > windowEnd) {
      uploads = 0;
      windowEnd = Date.now() + 60000;
    }
    if (
      ++uploads > 30 ||
      store.size >= 200 ||
      [...store.values()].reduce((s, d) => s + d.bytes.length, 0) + size >
        200000000
    )
      return json({}, 429);
    const id = token(),
      owner = token(),
      expires = Date.now() + ttl * 60000;
    const item = { owner, left, expires, bytes: Buffer.alloc(size) };
    store.set(id, item);
    try {
      let offset = 0;
      for await (const data of req) {
        data.copy(item.bytes, offset);
        offset += data.length;
      }
      if (offset !== size) throw Error();
      return json({ id, owner, left, expires });
    } catch {
      store.delete(id);
      return json({}, 400);
    }
  }
  const id = params.get("id"),
    item = store.get(id);
  if (!item) return json({}, 410);
  if (url.pathname === "/api/info")
    return json({ left: item.left, expires: item.expires });
  if (url.pathname === "/api/revoke" && item.owner === req.headers["x-owner"]) {
    store.delete(id);
    return json({});
  }
  if (url.pathname === "/api/claim") {
    // No await between lookup and decrement. Only one request can take the last opening.
    if (--item.left === 0) store.delete(id);
    res.writeHead(200, { "Content-Type": "application/octet-stream" });
    res.end(item.bytes);
    return;
  }
  json({}, 403);
});
app.listen(
  Number(process.env.PORT || 3180),
  process.env.HOST || "127.0.0.1",
  () => console.log("Ghost Drop on port " + app.address().port),
);
