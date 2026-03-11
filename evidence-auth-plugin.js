/**
 * Vite plugin: JWT auth for Evidence dev server.
 * Same logic as auth-proxy.js — one server does both.
 * Resolved from project root when Vite runs from .evidence/template.
 */

const ALLOWED_TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJuYW1lIjoic2hpdmFtLmd1cHRhMDJAZWxhc3RpYy5ydW4iLCJtb2JpbGVfbm8iOiI4NTc0NzI5OTYyIiwiYnVzaW5lc3NfdHlwZSI6IiIsInJvbGVfcHJvZmlsZV9uYW1lIjoiSUFNX1RFQ19TVVBfTDMiLCJ1c2VyIjp0cnVlLCJ0ZXJyaXRvcnkiOiIiLCJzZWxsZXIiOiIiLCJzdGF0ZSI6IiIsInJlZmVyZW5jZSI6IkN1c3RvbWVyIiwicmVmZXJlbmNlX2RvY3R5cGVfaWQiOiIiLCJmaXJzdF9uYW1lIjoiU2hpdmFtIiwibGFzdF9uYW1lIjoiR3VwdGEiLCJmdWxsX25hbWUiOiJTaGl2YW0gR3VwdGEiLCJleHAiOjE3NzU4MjA2NDcsImlhdCI6MTc3MzIyODY0NywiaXNzIjoiT25ib2FyZGluZy1TZXJ2aWNlIn0.v5JStKcRIOxHlDUo0pS4idw8oQMKX5O_Ku2qLDU1_n8';

function getToken(req) {
  const cookie = req.headers.cookie || '';
  const m = cookie.match(/\bjwt_token=([^;\s]+)/);
  if (m) return m[1].trim();
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return null;
}

function isAllowed(req) {
  const token = getToken(req);
  return token === ALLOWED_TOKEN;
}

function getUnauthorizedHtml(port) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Authentication required</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: system-ui, sans-serif; margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #1a1a2e; color: #e8e8e8; padding: 1rem; }
    .card { max-width: 420px; padding: 2rem; background: #252540; border-radius: 12px; box-shadow: 0 8px 32px rgba(0,0,0,0.3); text-align: center; }
    h1 { margin: 0 0 0.5rem; font-size: 1.5rem; }
    p { margin: 0 0 1rem; color: #a0a0b0; font-size: 0.95rem; line-height: 1.5; }
    a { color: #6b9fff; }
    code { background: #1a1a2e; padding: 0.2em 0.4em; border-radius: 4px; font-size: 0.9em; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Authentication required</h1>
    <p>You need to sign in to access this app. Use your login page, then open <a href="http://localhost:${port}">http://localhost:${port}</a> again.</p>
    <p>Ensure the <code>jwt_token</code> cookie is set or use <code>Authorization: Bearer &lt;token&gt;</code>.</p>
  </div>
</body>
</html>`;
}

function send401(res, port) {
  const html = getUnauthorizedHtml(port);
  res.writeHead(401, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': Buffer.byteLength(html, 'utf8'),
  });
  res.end(html);
}

/**
 * Vite plugin: run JWT auth before other middlewares.
 */
export default function evidenceAuthPlugin() {
  return {
    name: 'evidence-jwt-auth',
    configureServer(server) {
      const port = server.config.server?.port ?? 3000;
      server.middlewares.use((req, res, next) => {
        if (!isAllowed(req)) {
          send401(res, port);
          return;
        }
        next();
      });
    },
  };
}
