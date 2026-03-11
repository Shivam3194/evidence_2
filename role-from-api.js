/**
 * Fetches role from onboarding-service API and maps to Evidence routes using roles-access.json.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROLES_PATH = path.join(__dirname, 'roles-access.json');

const ONBOARDING_API_URL =
  process.env.ONBOARDING_API_URL || 'https://beta-logi-experience.elasticrun.in/onboarding-service/api/v2/role_profile_settings';
const CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes
const cache = new Map(); // token -> { role, routes, expires }

function loadRolesConfig() {
  const raw = fs.readFileSync(ROLES_PATH, 'utf8');
  return JSON.parse(raw);
}

/**
 * Find role config whose api_roles array contains the given API role string.
 */
function getRoleConfigByApiRole(apiRole) {
  if (!apiRole || typeof apiRole !== 'string') return null;
  const { roles } = loadRolesConfig();
  return roles.find((r) => r.api_roles && r.api_roles.includes(apiRole)) || null;
}

/**
 * Fetch role_profile_settings from onboarding API using JWT.
 * Returns { role, routes } or null if request fails or role not mapped.
 */
export async function fetchRoleProfile(token) {
  if (!token) return null;
  const cached = cache.get(token);
  if (cached && cached.expires > Date.now()) {
    return { role: cached.role, routes: cached.routes };
  }
  try {
    const res = await fetch(ONBOARDING_API_URL, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });
    if (!res.ok) return null;
    const body = await res.json();
    const apiRole = body?.data?.role;
    const roleConfig = getRoleConfigByApiRole(apiRole);
    if (!roleConfig) return null;
    const routes = roleConfig.routes || [];
    cache.set(token, {
      role: roleConfig.id,
      routes,
      expires: Date.now() + CACHE_TTL_MS,
    });
    return { role: roleConfig.id, routes };
  } catch (err) {
    console.error('Role profile fetch error:', err.message);
    return null;
  }
}

/**
 * Check if path is allowed for the given routes list.
 * routes may contain "*" for all, or exact paths like "/", "/bar-chart".
 */
export function isPathAllowed(requestPath, routes) {
  if (!routes || !Array.isArray(routes)) return false;
  const pathNormalized = requestPath.replace(/\?.*$/, '').replace(/\/$/, '') || '/';
  if (routes.includes('*')) return true;
  return routes.some((r) => {
    const norm = (r || '').replace(/\/$/, '') || '/';
    return pathNormalized === norm || pathNormalized.startsWith(norm + '/');
  });
}
