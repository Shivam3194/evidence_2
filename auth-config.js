/**
 * Role-based access config for the Evidence app.
 * Edit users and pageRules to match your needs.
 *
 * USERS: each user has username, password, and role.
 * PAGE_RULES: each rule says which path (prefix) requires which roles.
 *   - Paths not listed are visible to all logged-in users.
 *   - Paths listed are only visible to users whose role is in the allowed list.
 */

export const USERS = [
  { username: 'viewer', password: 'viewer123', role: 'viewer' },
  { username: 'admin', password: 'admin123', role: 'admin' },
  { username: 'manager', password: 'manager123', role: 'manager' },
];

/**
 * Path → roles that can access it.
 * Path is matched as prefix (e.g. "/new-page" matches "/new-page", "/new-page/", "/new-page/anything").
 * Omit a path to allow all authenticated users.
 */
export const PAGE_RULES = [
  { path: '/new-page', roles: ['admin', 'manager'] },
  // Add more as needed, e.g.:
  // { path: '/settings', roles: ['admin'] },
];

export const SESSION_SECRET =
  process.env.SESSION_SECRET || 'change-me-in-production-use-env';
