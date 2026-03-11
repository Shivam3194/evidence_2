/**
 * Role-based auth server for the Evidence app.
 * Serves the static build and restricts pages by user role.
 *
 * 1. Build the app: npm run build
 * 2. Run this server: node role-auth-server.js
 * 3. Open http://localhost:5000 — log in, then access app; restricted pages check role.
 */

import express from 'express';
import session from 'express-session';
import path from 'path';
import { fileURLToPath } from 'url';
import { USERS, PAGE_RULES, SESSION_SECRET } from './auth-config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BUILD_DIR = path.join(__dirname, 'build');
const PORT = Number(process.env.PORT) || 5000;

const app = express();

app.use(express.urlencoded({ extended: true }));
app.use(
  session({
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { secure: process.env.NODE_ENV === 'production', httpOnly: true },
  })
);

function findUser(username, password) {
  return USERS.find(
    (u) => u.username === username && u.password === password
  );
}

function canAccessPath(userRole, requestPath) {
  const normalized = requestPath.replace(/\/$/, '') || '/';
  for (const rule of PAGE_RULES) {
    const rulePath = rule.path.replace(/\/$/, '') || '/';
    if (normalized === rulePath || normalized.startsWith(rulePath + '/')) {
      return rule.roles.includes(userRole);
    }
  }
  return true;
}

const LOGIN_HTML = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Login</title></head>
<body style="font-family:sans-serif;max-width:320px;margin:80px auto;padding:24px;">
  <h2>Sign in</h2>
  <form method="post" action="/login">
    <p><label>Username <input type="text" name="username" required autofocus></label></p>
    <p><label>Password <input type="password" name="password" required></label></p>
    <p><button type="submit">Log in</button></p>
  </form>
  <p style="color:#666;font-size:14px;">Configure users and roles in auth-config.js</p>
</body>
</html>
`;

app.get('/login', (req, res) => {
  if (req.session?.user) return res.redirect('/');
  res.type('html').send(LOGIN_HTML);
});

app.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  const user = findUser(username, password);
  if (!user) {
    return res.redirect('/login?error=1');
  }
  req.session.user = { username: user.username, role: user.role };
  res.redirect(req.query.redirect || '/');
});

app.get('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/login'));
});

app.use((req, res, next) => {
  if (req.path === '/login' || req.path === '/logout') return next();
  if (!req.session?.user) {
    return res.redirect('/login?redirect=' + encodeURIComponent(req.originalUrl));
  }
  if (!canAccessPath(req.session.user.role, req.path)) {
    res.status(403).send(
      '<!DOCTYPE html><html><body style="font-family:sans-serif;padding:40px;">' +
        '<h2>Access denied</h2><p>Your role does not have access to this page.</p>' +
        '<p><a href="/">Go home</a> · <a href="/logout">Log out</a></p></body></html>'
    );
    return;
  }
  next();
});

app.use(express.static(BUILD_DIR, { index: false }));

app.get('*', (req, res) => {
  res.sendFile(path.join(BUILD_DIR, 'index.html'));
});

app.listen(PORT, () => {
  console.log('');
  console.log('  Role-based auth server running at http://localhost:' + PORT);
  console.log('  Log in, then use the app. Restricted pages enforce role from auth-config.js.');
  console.log('');
});
