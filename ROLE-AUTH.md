# Role-based access (role profile)

This project can serve the Evidence app behind a small server that enforces **roles** and **page rules**: only users with the right role can open certain pages.

---

## How it works

1. **Users** are defined in `auth-config.js` with a **username**, **password**, and **role** (e.g. `viewer`, `admin`, `manager`).
2. **Page rules** in `auth-config.js` say which path is allowed for which roles (e.g. `/new-page` only for `admin` and `manager`).
3. Paths not listed in page rules are visible to **all logged-in users**.
4. The server (`role-auth-server.js`) shows a login page, then serves the Evidence build and blocks access to restricted pages when the user’s role is not allowed.

---

## 1. Configure users and roles

Edit **`auth-config.js`**:

- **USERS**  
  Add or change users. Each has:
  - `username`
  - `password` (for production, use env vars or hashed passwords)
  - `role` (e.g. `viewer`, `admin`, `manager`)

- **PAGE_RULES**  
  Add or change rules. Each has:
  - `path` – path prefix (e.g. `/new-page` for `/new-page` and `/new-page/...`)
  - `roles` – list of roles that can access that path

Example:

```js
export const USERS = [
  { username: 'alice', password: 'alice-secret', role: 'admin' },
  { username: 'bob', password: 'bob-secret', role: 'viewer' },
];

export const PAGE_RULES = [
  { path: '/new-page', roles: ['admin'] },
  { path: '/settings', roles: ['admin'] },
];
```

So: **alice** can open `/new-page` and `/settings`; **bob** can open everything **except** those (and gets 403 if he tries).

---

## 2. Build and run with role auth

From the project root:

```bash
# Build the Evidence app (creates the build/ folder)
npm run build

# Run the role-auth server (serves build/ and enforces roles)
npm run serve:with-auth
```

Then open **http://localhost:5000** in your browser. You’ll see the login page; after logging in you get the app. Try opening a restricted page with a user that doesn’t have the role — you should get “Access denied”.

---

## 3. Port and secret

- **Port**  
  Default is **5000**. Override with env:

  ```bash
  PORT=8080 npm run serve:with-auth
  ```

- **Session secret**  
  For production, set a strong secret:

  ```bash
  SESSION_SECRET=your-long-random-secret npm run serve:with-auth
  ```

---

## 4. Deploying on your server

1. On the server, build the app: `npm run build`.
2. Run the auth server (and keep it running), e.g. with **pm2** or **systemd**:

   ```bash
   node role-auth-server.js
   ```

   Or:

   ```bash
   PORT=80 SESSION_SECRET=your-secret npm run serve:with-auth
   ```

3. Put a reverse proxy (e.g. Nginx) in front if you want HTTPS or a different port.

---

## Summary

| File / command            | Purpose |
|---------------------------|--------|
| `auth-config.js`         | Define users (username, password, role) and page rules (path → roles). |
| `role-auth-server.js`     | Login, session, role check, serve `build/`. |
| `npm run build`           | Build Evidence into `build/`. |
| `npm run serve:with-auth` | Run the role server; open http://localhost:5000. |

Paths not in **PAGE_RULES** are allowed for all logged-in users. Only paths you list are restricted by role.

**Note:** The server blocks **direct** access and **refresh** on restricted paths (e.g. opening or refreshing `/new-page`). If a user is already on the app and navigates to a restricted page via an in-app link without reloading, the server does not see that navigation (it’s client-side). For stricter control, you could later add logic to hide those links for users without the right role (e.g. by passing role to the client and hiding nav items).
