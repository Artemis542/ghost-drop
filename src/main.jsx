import icon from "./Favicon.svg?inline";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  History,
  ShieldCheck,
  Sun,
  Moon,
  Folder,
  MessageSquareMore,
  Radio,
  CloudUpload,
  Clock,
  Download,
  LockKeyhole,
  ArrowRight,
  ChevronDown,
  File,
  X,
  Copy,
  Check,
  Trash2,
  LoaderCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import QR from "qrcode";
import Ghost from "./Ghost";
import logo from "./Horizontal-Blanc.svg";
import { send, receive, api, offline } from "./share";
import "./style.css";
const favicon = document.createElement("link");
favicon.rel = "icon";
favicon.href = icon;
document.head.appendChild(favicon);
const tabs = ["Files", "Message", "Ghost Beam"];
const size = (n) =>
  n < 1000
    ? n + " B"
    : n < 1e6
      ? (n / 1000).toFixed(1) + " KB"
      : (n / 1e6).toFixed(2) + " MB";
const until = (t) =>
  new Date(t).toLocaleString(undefined, {
    dateStyle: "short",
    timeStyle: "short",
  });
const hosted = import.meta.env.MODE === "demo";
const localNote =
  "Local preview · Links work only in this browser with this file.";
function Select({ label, Icon, options, value, change }) {
  return (
    <label className="row">
      <Icon />
      {label}
      <span className="select">
        <select value={value} onChange={(e) => change(+e.target.value)}>
          {options.map(([v, s]) => (
            <option key={v} value={v}>
              {s}
            </option>
          ))}
        </select>
        <ChevronDown />
      </span>
    </label>
  );
}
function Password({ value, change }) {
  const [show, S] = useState(false);
  return (
    <div className="password">
      <input
        autoFocus
        placeholder="Enter password"
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => change(e.target.value)}
        autoComplete="off"
      />
      <button
        aria-label={show ? "Hide password" : "Show password"}
        onClick={() => S(!show)}
      >
        {show ? <EyeOff /> : <Eye />}
      </button>
    </div>
  );
}
function CopyBtn({ value, label = "Copy link" }) {
  const [state, S] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      S("Copied");
    } catch {
      prompt("Copy this text", value);
    }
    setTimeout(() => S(""), 1800);
  }
  return (
    <button className="cta" onClick={copy}>
      {state || label}
      {state ? <Check /> : <Copy />}
    </button>
  );
}
function App() {
  const [light, L] = useState(false),
    [tab, T] = useState(0),
    [files, F] = useState([]),
    [text, M] = useState(""),
    [ttl, A] = useState(60),
    [left, B] = useState(1),
    [lock, K] = useState(false),
    [pass, P] = useState(""),
    [busy, W] = useState(false),
    [drag, D] = useState(false),
    [error, E] = useState(""),
    [dialog, G] = useState(""),
    [done, R] = useState(null),
    [qr, Q] = useState(""),
    [hash, H] = useState(location.hash),
    [opened, O] = useState(null),
    [info, I] = useState(null);
  const [drops, U] = useState(() => {
    try {
      return JSON.parse(localStorage.ghostDrops || "[]").filter(
        (a) => a.expires > Date.now(),
      );
    } catch {
      return [];
    }
  });
  const input = useRef(),
    modal = useRef();
  const [id, secret] = hash.slice(1).split("~"),
    incoming = Boolean(hash);
  function historySave(arr) {
    U(arr);
    try {
      localStorage.ghostDrops = JSON.stringify(arr);
    } catch {
      E("History unavailable. Save your link now.");
    }
  }
  useEffect(() => {
    const change = () => {
      if (location.hash === hash) return;
      H(location.hash);
      P("");
      O(null);
      R(null);
      E("");
      I(null);
      G("");
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, [hash]);
  useEffect(() => {
    if (incoming) {
      let cancel = false;
      if (
        !/^[\w-]{32}$/.test(id) ||
        !secret ||
        !/^([\w-]{43}|[\w-]{22}\.[\w-]{54})$/.test(secret)
      ) {
        E("Incomplete drop link.");
        return;
      }
      api("info", { id })
        .then((v) => {
          if (!cancel) I(v);
        })
        .catch((e) => {
          if (!cancel) E(e.message);
        });
      return () => {
        cancel = true;
      };
    }
  }, [hash]);
  useEffect(
    () => () => opened?.files.forEach((f) => URL.revokeObjectURL(f.href)),
    [opened],
  );
  useEffect(() => {
    Q("");
    if (done && !offline)
      QR.toDataURL(done.link, {
        width: 220,
        margin: 2,
        errorCorrectionLevel: "M",
      })
        .then(Q)
        .catch(() => {});
  }, [done]);
  useEffect(() => {
    if (dialog) modal.current.showModal();
    else modal.current.close();
    if (dialog === "My Drops")
      Promise.all(
        drops.map(async (a) => {
          try {
            return { ...a, ...(await api("info", { id: a.id })) };
          } catch {
            return { ...a, left: 0 };
          }
        }),
      ).then(U);
  }, [dialog]);
  function add(list) {
    const next = files.concat(Array.from(list));
    E("");
    if (next.length > 5 || next.reduce((a, f) => a + f.size, 0) > 25e6) {
      E("Choose up to 5 files, 25 MB total.");
      return;
    }
    F(next);
  }
  async function create() {
    if (tab === 0 && !files.length) {
      input.current.click();
      return;
    }
    if (tab === 1 && !text.trim()) {
      E("Write a message first.");
      return;
    }
    if (lock && pass.length < 8) {
      E("Use at least 8 characters for your password.");
      return;
    }
    E("");
    W(true);
    try {
      const entry = await send(
        tab === 0 ? files : [],
        tab === 1 ? text : "",
        lock ? pass : "",
        ttl,
        left,
      );
      R(entry);
      historySave([
        entry,
        ...drops.filter((a) => a.expires > Date.now()).slice(0, 49),
      ]);
      F([]);
      M("");
      K(false);
      P("");
    } catch (e) {
      E(e.message);
    } finally {
      W(false);
    }
  }
  async function reveal() {
    E("");
    W(true);
    try {
      O(await receive(id, secret, pass));
      P("");
    } catch (e) {
      E(e.message);
    } finally {
      W(false);
    }
  }
  function home() {
    if (busy) return;
    if (incoming) location.hash = "";
    R(null);
    T(0);
    E("");
    G("");
  }
  const footer = (
    <footer>
      <ShieldCheck />
      Encrypted in your browser
    </footer>
  );
  const err = error && (
    <p className="error" role="alert">
      {error}
    </p>
  );
  return (
    <main className={light ? "light" : ""}>
      <header>
        <button onClick={home}>
          <img alt="Ghost Drop" src={logo} />
        </button>
        <nav>
          <button aria-label="My Drops" onClick={() => G("My Drops")}>
            <History />
            <span>My Drops</span>
          </button>
          <button aria-label="Security" onClick={() => G("Security")}>
            <ShieldCheck />
            <span>Security</span>
          </button>
          <em />
          <button aria-label="Toggle theme" onClick={() => L(!light)}>
            {light ? <Moon /> : <Sun />}
          </button>
        </nav>
      </header>
      <div className="stage">
        <section className="hero">
          <Ghost
            pose={done || opened ? 2 : tab === 1 ? 1 : 0}
            busy={busy}
            drag={drag}
          />
          <div className="headline">
            <h1>
              Share it.
              <br />
              <span>Let it vanish.</span>
            </h1>
            <p>Private transfers. Temporary links.</p>
          </div>
        </section>
        <section className="panel">
          {hosted && (
            <small
              style={{
                display: "block",
                textAlign: "center",
                marginBottom: "1em",
              }}
            >
              Public demo · Use test data only. Never open untrusted files.
            </small>
          )}
          {incoming ? (
            <div className="result">
              <h2>
                {opened
                  ? "Drop opened"
                  : info
                    ? "A drop for you"
                    : "Private drop"}
              </h2>
              {opened ? (
                <>
                  {opened.text ? (
                    <>
                      <pre>{opened.text}</pre>
                      <CopyBtn value={opened.text} label="Copy message" />
                    </>
                  ) : (
                    opened.files.map((f, i) => (
                      <a
                        className="item"
                        key={i}
                        href={f.href}
                        download={f.name}
                      >
                        <File />
                        <span>{f.name}</span>
                        <small>{size(f.size)}</small>
                        <Download />
                      </a>
                    ))
                  )}
                  <p>Save before leaving this page.</p>
                </>
              ) : (
                info && (
                  <>
                    <p>
                      {info.left === 1
                        ? "Opening this drop will use its last view."
                        : info.left + " openings remaining."}
                      <br />
                      Expires {until(info.expires)}
                    </p>
                    {secret.includes(".") && (
                      <Password value={pass} change={P} />
                    )}
                    <button className="cta" disabled={busy} onClick={reveal}>
                      {busy ? "Opening…" : "Open drop"}
                      <LockKeyhole />
                    </button>
                  </>
                )
              )}
              {err}
              <button className="link" onClick={home}>
                Create your own drop
              </button>
            </div>
          ) : done ? (
            <div className="result">
              <h2>Your drop is ready</h2>
              <p>
                {done.label} ·{" "}
                {done.left === 1 ? "One opening" : done.left + " openings"}
                <br />
                Expires {until(done.expires)}
              </p>
              {qr && (
                <img className="qr" alt="QR code for this drop" src={qr} />
              )}
              <input
                aria-label="Drop link"
                readOnly
                value={done.link}
                onFocus={(e) => e.target.select()}
              />
              <CopyBtn value={done.link} />
              {err}
              <button className="link" onClick={home}>
                Create another drop
              </button>
            </div>
          ) : (
            <>
              <fieldset disabled={busy}>
                <div className="tabs">
                  {[Folder, MessageSquareMore, Radio].map((Icon, i) => (
                    <button
                      aria-pressed={tab === i}
                      key={i}
                      onClick={() => {
                        if (i === 2) {
                          G("Ghost Beam");
                          return;
                        }
                        T(i);
                        E("");
                      }}
                    >
                      <Icon />
                      {tabs[i]}
                    </button>
                  ))}
                </div>
                {tab === 0 ? (
                  <div
                    className={"zone " + (drag ? "drag" : "")}
                    onDragOver={(e) => {
                      e.preventDefault();
                      D(true);
                    }}
                    onDragLeave={() => D(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      D(false);
                      add(e.dataTransfer.files);
                    }}
                  >
                    <input
                      hidden
                      ref={input}
                      type="file"
                      multiple
                      onChange={(e) => {
                        add(e.target.files);
                        e.target.value = "";
                      }}
                    />
                    {!files.length ? (
                      <button
                        className="browse"
                        onClick={() => input.current.click()}
                      >
                        <CloudUpload />
                        <strong>
                          {drag
                            ? "Release to add files"
                            : "Drop your files here"}
                        </strong>
                        <span>
                          or <u>browse files</u>
                        </span>
                        <small>Up to 5 files · 25 MB total</small>
                      </button>
                    ) : (
                      <div className="items">
                        {files.map((f, i) => (
                          <div key={i} className="item">
                            <File />
                            <span>{f.name}</span>
                            <small>{size(f.size)}</small>
                            <button
                              aria-label="Remove file"
                              onClick={() => {
                                F(files.filter((a, j) => i !== j));
                                E("");
                              }}
                            >
                              <X />
                            </button>
                          </div>
                        ))}
                        {files.length < 5 && (
                          <button
                            className="link"
                            onClick={() => input.current.click()}
                          >
                            + Add files
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="zone">
                    <textarea
                      placeholder="Write a secret message…"
                      autoFocus
                      value={text}
                      maxLength={10000}
                      onChange={(e) => M(e.target.value)}
                    />
                    <small>{text.length} / 10,000</small>
                  </div>
                )}
                <Select
                  Icon={Clock}
                  label="Expires in"
                  options={[
                    [5, "5 minutes"],
                    [15, "15 minutes"],
                    [60, "1 hour"],
                    [1440, "24 hours"],
                  ]}
                  value={ttl}
                  change={A}
                />
                <Select
                  Icon={Download}
                  label={tab ? "Openings" : "Downloads"}
                  options={[
                    [1, "Once"],
                    [3, "3 times"],
                    [5, "5 times"],
                    [10, "10 times"],
                  ]}
                  value={left}
                  change={B}
                />
                <div className="row">
                  <LockKeyhole />
                  Password
                  <button
                    role="switch"
                    aria-checked={lock}
                    aria-label="Password"
                    onClick={() => {
                      K(!lock);
                      P("");
                      E("");
                    }}
                  >
                    <b />
                  </button>
                </div>
                {lock && <Password value={pass} change={P} />}
                {err}
                <button className="cta" onClick={create}>
                  {busy ? (
                    <>
                      <LoaderCircle className="spin" />
                      Creating…
                    </>
                  ) : (
                    <>
                      Create Drop
                      <ArrowRight />
                    </>
                  )}
                </button>
              </fieldset>
            </>
          )}
          {footer}
          {offline && <small className="local">{localNote}</small>}
        </section>
      </div>
      <dialog
        ref={modal}
        onCancel={() => G("")}
        onClick={(e) => {
          if (e.target === modal.current) G("");
        }}
      >
        <section>
          <h2>
            {dialog}
            <button aria-label="Close" onClick={() => G("")}>
              <X />
            </button>
          </h2>
          {dialog === "Security" ? (
            <>
              <h3>Encrypted before transfer</h3>
              <p>
                Files, names and messages use AES-256-GCM. The link contains the
                key after #. With a password, that key is wrapped locally. Send
                the password separately.
              </p>
              <h3>Know the limits</h3>
              <p>
                Opening retrieves the entire drop and uses one download.
                Recipients can keep copies. The server sees size, timing and
                limits. My Drops stores links on this device. Only open trusted
                files.
              </p>
              <p>
                {offline
                  ? localNote
                  : hosted
                    ? "Public demo · Encrypted transfers become inaccessible at expiry. Cleanup runs on subsequent requests. Use only test data."
                    : "Prototype · Server restarts erase drops. Use test data only."}
              </p>
            </>
          ) : dialog === "Ghost Beam" ? (
            <>
              <Radio size={46} />
              <h3>Direct transfer · Coming next</h3>
              <p>
                Device-to-device sharing is planned for the next version. You
                can already share an encrypted link using Files or Message.
              </p>
              <button className="cta" onClick={() => G("")}>
                Back to transfer
              </button>
            </>
          ) : (
            <>
              <p>
                Links saved on this device. Anyone with access to this browser
                may see them.
              </p>
              {!drops.length && <h3>No drops yet</h3>}
              {drops.map((a) => (
                <div className="record" key={a.id}>
                  <strong>{a.label}</strong>
                  <small>
                    {a.left
                      ? a.left + " left · " + until(a.expires)
                      : "Unavailable"}
                  </small>
                  {a.left > 0 ? (
                    <>
                      <CopyBtn value={a.link} />
                      <button
                        className="link"
                        onClick={async () => {
                          if (confirm("Revoke this drop for everyone?")) {
                            try {
                              await api("revoke", { id: a.id, owner: a.owner });
                              historySave(drops.filter((d) => d !== a));
                            } catch (e) {
                              alert(e.message);
                            }
                          }
                        }}
                      >
                        <Trash2 />
                        Revoke
                      </button>
                    </>
                  ) : (
                    <button
                      className="link"
                      onClick={() => historySave(drops.filter((d) => d !== a))}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </>
          )}
        </section>
      </dialog>
    </main>
  );
}
createRoot(document.getElementById("root")).render(<App />);
