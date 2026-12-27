# Ghost Drop

Share it. Let it vanish.

**[Try Ghost Drop in your browser →](https://ghost-drop-artemis542.curlybison8.chatgpt.site/)**

No installation or sign-in required. Use sample files only. Create a drop and open its link in another browser or scan the QR code on your phone. Opening a single-use link consumes it.

Send an encrypted file bundle or message through an expiring link. This portfolio prototype features an interactive Three.js mascot. The [hosted demo](hosted/README.md) uses a separate backend from the local development server.

[Français](README.fr.md) · [Roadmap](docs/ROADMAP.md) · [Agent instructions](AGENTS.md) · [Handoff](docs/HANDOFF.md) · [Documentation](docs/README.md)

![Ghost Drop desktop preview](docs/desktop.png)

## Run locally

With Node 22.12+ or 24, run `node server.mjs` from the repository root. The compiled app is included. Open http://127.0.0.1:3180 in two browsers on the same machine.

1. Choose Files (up to five, 25 MB combined) or Message.
2. Set the lifetime and number of openings. Optionally add a password and share it separately.
3. Create a drop, copy the link and open it in the second browser. One opening retrieves the whole bundle. Save the files before leaving.
4. Revoke a link in My Drops. Anyone using the same browser profile may see saved links.

Opening dist/index.html directly runs a same-browser sandbox where local file storage is supported. A localhost QR code cannot connect another device. **Ghost Beam is planned.** The existing QR code shares a link. WebRTC pairing and peer-to-peer transfer are tracked in [GD-02 through GD-04](docs/ROADMAP.md).

## Build and verify

Run `npm ci`, `npm run build`, then `python3 notices.py` with Python 3.10+. Restart the server to load the new build. Run `npm test` for the server checks. With the server running, use `python3 tests/browser.py` with Python Playwright and Chromium installed. See [test coverage](docs/TESTING.md) and the [mobile preview](docs/mobile.png).

## Local server security and scope

The browser encrypts data with AES-256-GCM. The fragment contains key material. Optional password wrapping uses PBKDF2 and AES-KW. Treat the entire link and QR code as secrets. The server holds ciphertext in process memory and loses all drops on restart. It checks expiration at access time. An interrupted transfer can consume a view. Revocation cannot erase copies. This prototype has not been independently audited. Keep the development server on loopback. Read the [risk notes](docs/SECURITY.md).

[Personal and educational license](LICENSE) · [Brand policy](BRANDING.md) · [Third-party notices](THIRD-PARTY.txt)
