/**
 * Auth proxy for Evidence app — JWT from cookie/Bearer, then onboarding-service API for role,
 * then allow only routes permitted for that role (roles-access.json).
 */

import http from 'http';
import httpProxy from 'http-proxy';
import { fetchRoleProfile, isPathAllowed } from './role-from-api.js';

const EVIDENCE_PORT = Number(process.env.EVIDENCE_PORT) || 3000;
const PROXY_PORT = Number(process.env.PROXY_PORT) || 4000;
const TARGET = `http://127.0.0.1:${EVIDENCE_PORT}`;

const EVIDENCE_PAGE_PATHS = ['/', '/bar-chart', '/new-page', '/us-map', '/settings', '/explore', '/explore/console', '/explore/schema'];

const proxy = httpProxy.createProxyServer({ target: TARGET, ws: true });

function getToken(req) {
  const cookie = req.headers.cookie || '';
  const m = cookie.match(/\bjwt_token=([^;\s]+)/);
  if (m) return m[1].trim();
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return null;
}

function getPathname(url) {
  const pathname = (url || '').split('?')[0] || '/';
  return pathname.endsWith('/') && pathname !== '/' ? pathname.slice(0, -1) : pathname;
}

function isPageRequest(pathname) {
  return pathname === '/' || EVIDENCE_PAGE_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'));
}

async function checkAuthAndRoute(req) {
  const token = getToken(req);
  if (!token) return { ok: false, status: 401 };
  const profile = await fetchRoleProfile(token);
  if (!profile) return { ok: false, status: 401 };
  const pathname = getPathname(req.url);
  if (isPageRequest(pathname) && !isPathAllowed(pathname, profile.routes)) return { ok: false, status: 403, role: profile.role };
  return { ok: true, role: profile.role };
}

function getUnauthorizedHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Authentication required</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: system-ui, -apple-system, sans-serif;
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #1a1a2e;
      color: #e8e8e8;
      padding: 1rem;
    }
    .card {
      max-width: 420px;
      padding: 2rem;
      background: #252540;
      border-radius: 12px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.3);
      text-align: center;
    }
    h1 {
      margin: 0 0 0.5rem;
      font-size: 1.5rem;
      font-weight: 600;
    }
    p {
      margin: 0 0 1rem;
      color: #a0a0b0;
      font-size: 0.95rem;
      line-height: 1.5;
    }
    a {
      color: #6b9fff;
      text-decoration: none;
    }
    a:hover { text-decoration: underline; }
    code { background: #1a1a2e; padding: 0.2em 0.4em; border-radius: 4px; font-size: 0.9em; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Authentication required</h1>
    <p>You need to sign in to access this app. Use your login page to get a valid session, then open <a href="http://localhost:${PROXY_PORT}">http://localhost:${PROXY_PORT}</a> again.</p>
    <p>If you have a JWT, ensure the <code>jwt_token</code> cookie is set or use <code>Authorization: Bearer &lt;token&gt;</code>.</p>
  </div>
</body>
</html>`;
}

function send401(res) {
  const html = getUnauthorizedHtml();
  res.writeHead(401, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': Buffer.byteLength(html, 'utf8'),
  });
  res.end(html);
}

function getForbiddenHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Access denied</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: system-ui, sans-serif; margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #1a1a2e; color: #e8e8e8; padding: 1rem; }
    .card { max-width: 420px; padding: 2rem; background: #252540; border-radius: 12px; box-shadow: 0 8px 32px rgba(0,0,0,0.3); text-align: center; }
    h1 { margin: 0 0 0.5rem; font-size: 1.5rem; }
    p { margin: 0 0 1rem; color: #a0a0b0; font-size: 0.95rem; line-height: 1.5; }
    a { color: #6b9fff; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Access denied</h1>
    <p>Your role does not have access to this page.</p>
    <p><a href="http://localhost:${PROXY_PORT}">Go to home</a></p>
  </div>
</body>
</html>`;
}

function send403(res) {
  const html = getForbiddenHtml();
  res.writeHead(403, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': Buffer.byteLength(html, 'utf8'),
  });
  res.end(html);
}

const server = http.createServer(async (req, res) => {
  const result = await checkAuthAndRoute(req);
  if (!result.ok) {
    if (result.status === 401) send401(res);
    else send403(res);
    return;
  }
  proxy.web(req, res, { target: TARGET });
});

server.on('upgrade', async (req, socket, head) => {
  const result = await checkAuthAndRoute(req);
  if (!result.ok) {
    socket.write(`HTTP/1.1 ${result.status} ${result.status === 401 ? 'Unauthorized' : 'Forbidden'}\r\n\r\n`);
    socket.destroy();
    return;
  }
  proxy.ws(req, socket, head, { target: TARGET });
});

proxy.on('error', (err, req, res) => {
  console.error('Proxy error:', err.message);
  if (res && !res.headersSent) {
    res.writeHead(502, { 'Content-Type': 'text/plain' });
    res.end('Evidence app is not running. First run: npm run dev');
  }
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error('');
    console.error('  Port ' + PROXY_PORT + ' is already in use.');
    console.error('  Stop the other process (e.g. Evidence dev) or use another port:');
    console.error('  PROXY_PORT=4000 node auth-proxy.js');
    console.error('');
    process.exit(1);
  }
  throw err;
});

server.listen(PROXY_PORT, () => {
  console.log('');
  console.log('  Auth proxy is running (JWT + role from onboarding API).');
  console.log('  Open in your browser: http://localhost:' + PROXY_PORT);
  console.log('  JWT from cookie (jwt_token) or Authorization: Bearer <token>');
  console.log('  Role from onboarding-service/api/v2/role_profile_settings → routes from roles-access.json');
  console.log('  Set ONBOARDING_API_URL to the full API URL if needed.');
  console.log('');
});
