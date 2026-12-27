// The bundle step appends the single-file interface as the HTML constant.
const noCache = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};
const json = (obj = {}, status = 200) =>
  Response.json(obj, { status, headers: noCache });
const token = () =>
  btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24))))
    .replaceAll("+", "-")
    .replaceAll("/", "_");
async function erase(env, id) {
  await env.BUCKET.delete(id);
  await env.DB.prepare(
    "DELETE FROM drops WHERE id=? AND ready=1 AND (views=0 OR expires<=?)",
  )
    .bind(id, Date.now())
    .run();
}
async function sweep(env) {
  const { results } = await env.DB.prepare(
    "SELECT id FROM drops WHERE expires<=? OR views=0 LIMIT 8",
  )
    .bind(Date.now())
    .all();
  for (const { id } of results) {
    await env.BUCKET.delete(id);
    await env.DB.prepare("DELETE FROM drops WHERE id=?").bind(id).run();
  }
}
async function handle(req, env, ctx) {
  const url = new URL(req.url),
    path = url.pathname,
    q = url.searchParams;
  if (path === "/" && ["GET", "HEAD"].includes(req.method))
    return new Response(req.method === "HEAD" ? null : HTML, {
      headers: {
        ...noCache,
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy":
          "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'",
      },
    });
  if (!path.startsWith("/api/")) return json({}, 404);
  if (
    req.method !== "POST" ||
    req.headers.get("x-ghost-drop") !== "1" ||
    (req.headers.has("origin") && req.headers.get("origin") !== url.origin)
  )
    return json({}, 403);
  const db = env.DB;
  ctx.waitUntil(sweep(env));
  if (path === "/api/create") {
    const ttl = Number(q.get("ttl")),
      left = Number(q.get("left")),
      size = Number(req.headers.get("content-length"));
    if (
      ![5, 15, 60, 1440].includes(ttl) ||
      ![1, 3, 5, 10].includes(left) ||
      !Number.isSafeInteger(size) ||
      size < 28 ||
      size > 25100000
    )
      return json({}, 400);
    const id = token(),
      owner = token(),
      now = Date.now(),
      expires = now + ttl * 60000;
    const row = await db
      .prepare(
        `INSERT INTO drops(id,owner,expires,views,bytes,created)
 SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM drops)<200
 AND (SELECT COALESCE(SUM(bytes),0) FROM drops)+?<=200000000
 AND (SELECT COUNT(*) FROM drops WHERE created>?)<30 RETURNING id`,
      )
      .bind(id, owner, expires, left, size, now, size, now - 60000)
      .first();
    if (!row) return json({}, 429);
    try {
      await env.BUCKET.put(id, req.body);
      const ready = await db
        .prepare(
          "UPDATE drops SET ready=1 WHERE id=? AND expires>? RETURNING id",
        )
        .bind(id, Date.now())
        .first();
      if (!ready) throw Error("expired");
      return json({ id, owner, left, expires });
    } catch {
      await env.BUCKET.delete(id);
      await db.prepare("DELETE FROM drops WHERE id=?").bind(id).run();
      return json({}, 503);
    }
  }
  const id = q.get("id");
  if (!id || !/^[\w-]{32}$/.test(id)) return json({}, 400);
  if (path === "/api/info") {
    const row = await db
      .prepare(
        "SELECT views,expires FROM drops WHERE id=? AND ready=1 AND views>0 AND expires>?",
      )
      .bind(id, Date.now())
      .first();
    return row
      ? json({ left: row.views, expires: row.expires })
      : json({}, 410);
  }
  if (path === "/api/revoke") {
    const row = await db
      .prepare(
        "UPDATE drops SET views=0 WHERE id=? AND owner=? AND ready=1 RETURNING id",
      )
      .bind(id, req.headers.get("x-owner") || "")
      .first();
    if (!row) return json({}, 403);
    await erase(env, id);
    return json();
  }
  if (path === "/api/claim") {
    // Acquire the object before debiting the last opening. Never return it without a successful update.
    const object = await env.BUCKET.get(id);
    if (!object) return json({}, 410);
    const claim = await db
      .prepare(
        "UPDATE drops SET views=views-1 WHERE id=? AND ready=1 AND expires>? AND views>0 RETURNING views",
      )
      .bind(id, Date.now())
      .first();
    if (!claim) {
      await object.body.cancel();
      return json({}, 410);
    }
    if (!claim.views) ctx.waitUntil(erase(env, id));
    return new Response(object.body, {
      headers: { ...noCache, "Content-Type": "application/octet-stream" },
    });
  }
  return json({}, 404);
}
export default {
  async fetch(req, env, ctx) {
    try {
      return await handle(req, env, ctx);
    } catch {
      return json({}, 503);
    }
  },
};
