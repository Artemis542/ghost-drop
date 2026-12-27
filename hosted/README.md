# Public demo adapter

The local server stays bound to loopback. The public demo uses a separate Cloudflare Worker with a D1 binding named `DB` and an R2 binding named `BUCKET`. No credentials or user data are part of the build.

## Reproduce the artifact

Run from the repository root with Node 24, npm and Python 3.10+. Use a separate deployment checkout containing its own Sites manifest. Do not publish the development server.

```sh
npm ci
npx vite build --mode demo --outDir /tmp/gd-demo
python3 notices.py /tmp/gd-demo/index.html
node hosted/package.mjs /tmp/gd-demo/index.html /path/to/hosting-checkout
node --test tests/hosted.test.mjs
```

The packager writes dist/server/index.js and the ordered drizzle migrations. Keep existing migration files immutable. Deploy the artifact with its .openai/hosting.json through Sites. GitHub pushes do not deploy it. Verify the root URL, test a synthetic protected message in separate profiles and remove test drops. To roll back, restore the previous compatible Worker or restrict the demo to its owner if there is no previous version. Existing data and bindings persist independently.

## Limits

The public app is for synthetic tests. Each create reserves a slot atomically before the ciphertext is stored. The service limits outstanding records to 200 and reserves at most 200 MB of encrypted payloads. At most 30 still-recorded reservations created in the past minute may coexist. This is not per-user rate limiting. A drop is inaccessible after expiry even if its object has not yet been deleted. Each API request schedules cleanup of up to eight expired or spent entries. Without traffic, physical cleanup can be delayed. A final claim or revocation also requests immediate removal. No scheduled purge, malware screening, abuse response system or independent security assessment is provided.
