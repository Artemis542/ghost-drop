export const offline = location.protocol === "file:";
const enc = new TextEncoder(),
  subtle = crypto.subtle,
  random = (n) => crypto.getRandomValues(new Uint8Array(n));
const encode = (a) =>
  btoa(String.fromCharCode(...new Uint8Array(a)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
const decode = (s) =>
  Uint8Array.from(atob(s.replaceAll("-", "+").replaceAll("_", "/")), (c) =>
    c.charCodeAt(0),
  );
const gone = "This drop has expired, was revoked or has already been opened.";
// An HTML download uses local IndexedDB as a same-browser sandbox.
function local(action, data, bytes) {
  return new Promise((resolve, reject) => {
    const db = indexedDB.open("ghost-demo", 1);
    db.onupgradeneeded = () => db.result.createObjectStore("items");
    db.onerror = () => reject(Error("Local storage unavailable."));
    db.onsuccess = () => {
      const tx = db.result.transaction("items", "readwrite"),
        store = tx.objectStore("items");
      let result, err;
      tx.oncomplete = () => {
        db.result.close();
        if (err) reject(err);
        else resolve(result);
      };
      tx.onabort = () => reject(Error("Local storage is full or unavailable."));
      const cursor = store.openCursor();
      cursor.onsuccess = () => {
        const c = cursor.result;
        if (c) {
          if (c.value.expires <= Date.now()) c.delete();
          c.continue();
        }
      };
      if (action === "create") {
        result = {
          id: encode(random(24)),
          owner: encode(random(24)),
          left: data.left,
          expires: Date.now() + 60000 * data.ttl,
        };
        store.put({ ...result, bytes }, result.id);
        return;
      }
      const req = store.get(data.id);
      req.onsuccess = () => {
        const item = req.result;
        if (!item || item.expires <= Date.now()) {
          err = Error(gone);
          return;
        }
        if (action === "claim") {
          result = item.bytes;
          if (--item.left) store.put(item, data.id);
          else store.delete(data.id);
        } else if (action === "revoke") {
          if (item.owner === data.owner) store.delete(data.id);
          else err = Error("Missing permission.");
        } else result = { left: item.left, expires: item.expires };
      };
    };
  });
}
export async function api(action, { owner, ...data }, bytes) {
  if (offline) return local(action, { owner, ...data }, bytes);
  const r = await fetch("/api/" + action + "?" + new URLSearchParams(data), {
    method: "POST",
    headers: { "x-ghost-drop": "1", ...(owner ? { "x-owner": owner } : {}) },
    body: bytes,
  });
  if (!r.ok)
    throw Error(
      r.status === 410
        ? gone
        : r.status === 429
          ? "Server busy. Try again later."
          : "Transfer unavailable. Check the server.",
    );
  return action === "claim" ? r.arrayBuffer() : r.json();
}
async function wrapping(password, salt) {
  const material = await subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: 600000 },
    material,
    { name: "AES-KW", length: 256 },
    false,
    ["wrapKey", "unwrapKey"],
  );
}
export async function send(files, text, password, ttl, left) {
  if (!subtle) throw Error("Open Ghost Drop on HTTPS or localhost.");
  const key = await subtle.generateKey({ name: "AES-GCM", length: 256 }, true, [
    "encrypt",
    "decrypt",
  ]);
  const salt = random(16);
  const fragment = password
    ? encode(salt) +
      "." +
      encode(
        await subtle.wrapKey(
          "raw",
          key,
          await wrapping(password, salt),
          "AES-KW",
        ),
      )
    : encode(await subtle.exportKey("raw", key));
  const header = enc.encode(
    JSON.stringify({ text, files: files.map((f) => [f.name, f.size]) }),
  );
  const length = new DataView(new ArrayBuffer(4));
  length.setUint32(0, header.length);
  const iv = random(12);
  const cipher = await subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    await new Blob([length, header, ...files]).arrayBuffer(),
  );
  const bytes = await new Blob([iv, cipher]).arrayBuffer();
  const entry = await api("create", { ttl, left }, bytes);
  return {
    ...entry,
    link: location.href.split("#")[0] + "#" + entry.id + "~" + fragment,
    label: text
      ? "Secret message"
      : files.length + " file" + (files.length > 1 ? "s" : ""),
  };
}
export async function receive(id, fragment, password) {
  const [a, b] = fragment.split(".");
  let key;
  try {
    key = b
      ? await subtle.unwrapKey(
          "raw",
          decode(b),
          await wrapping(password, decode(a)),
          "AES-KW",
          "AES-GCM",
          false,
          ["decrypt"],
        )
      : await subtle.importKey("raw", decode(a), "AES-GCM", false, ["decrypt"]);
  } catch {
    throw Error("Incorrect password or incomplete link.");
  }
  const bytes = await api("claim", { id });
  const plain = await subtle.decrypt(
    { name: "AES-GCM", iv: bytes.slice(0, 12) },
    key,
    bytes.slice(12),
  );
  let pos = 4 + new DataView(plain).getUint32(0);
  const { text, files } = JSON.parse(
    new TextDecoder().decode(plain.slice(4, pos)),
  );
  if (typeof text !== "string" || files.length > 5)
    throw Error("Invalid drop.");
  return {
    text,
    files: files.map(([name, size]) => {
      if (
        !Number.isSafeInteger(size) ||
        size < 0 ||
        pos + size > plain.byteLength ||
        typeof name !== "string"
      )
        throw Error("Invalid file.");
      const blob = new Blob([plain.slice(pos, pos + size)], {
        type: "application/octet-stream",
      });
      pos += size;
      return { name, size, href: URL.createObjectURL(blob) };
    }),
  };
}
