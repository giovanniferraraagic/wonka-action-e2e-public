# vulnerable-app

Minimal zero-dependency Node.js (>= 22.5.0) HTTP service used as a local feasibility-spike Target.

Endpoints:
- `GET /health`
- `GET /users?name=<name>`
- `GET /files?name=<name>`

Run locally: `node server.js` (listens on `127.0.0.1`, configurable via `PORT`).

This repository is an intentionally vulnerable test fixture for rosso-security Action runs.
