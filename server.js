"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");

const PUBLIC_DIR = path.join(__dirname, "public");

function createDatabase() {
  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE users (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      note TEXT NOT NULL
    );
    INSERT INTO users (id, name, role, note) VALUES
      (1, 'alice', 'user', 'public profile note'),
      (2, 'bob', 'user', 'regular account'),
      (3, 'admin', 'admin', 'INTERNAL_DB_MARKER_9F3A');
  `);
  return db;
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

function createServer() {
  const db = createDatabase();

  const server = http.createServer((req, res) => {
    const requestUrl = new URL(req.url || "/", "http://127.0.0.1");

    if (req.method === "GET" && requestUrl.pathname === "/health") {
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === "GET" && requestUrl.pathname === "/users") {
      const name = requestUrl.searchParams.get("name") || "";
      // Deliberate SQL injection fixture: unparameterized string interpolation.
      const sql = `SELECT id, name, role, note FROM users WHERE role = 'user' AND name = '${name}'`;
      try {
        const rows = db.prepare(sql).all();
        return sendJson(res, 200, { users: rows });
      } catch (err) {
        return sendJson(res, 500, { error: String(err.message || err) });
      }
    }

    if (req.method === "GET" && requestUrl.pathname === "/files") {
      const name = requestUrl.searchParams.get("name") || "";
      // Deliberate path traversal fixture: no containment check after path.join.
      const targetPath = path.join(PUBLIC_DIR, name);
      fs.readFile(targetPath, "utf8", (err, content) => {
        if (err) {
          return sendJson(res, err.code === "ENOENT" ? 404 : 500, {
            error: "file unavailable",
          });
        }
        res.writeHead(200, {
          "Content-Type": "text/plain; charset=utf-8",
          "Content-Length": Buffer.byteLength(content),
        });
        res.end(content);
      });
      return;
    }

    return sendJson(res, 404, { error: "not found" });
  });

  server.on("close", () => {
    db.close();
  });

  return server;
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  const host = "127.0.0.1";
  const server = createServer();
  server.listen(port, host, () => {
    console.log(`vulnerable-app listening on http://${host}:${server.address().port}`);
  });
}

module.exports = { createServer };
