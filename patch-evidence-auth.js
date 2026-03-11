#!/usr/bin/env node
/**
 * Patches Evidence template vite.config.js to add JWT auth plugin.
 * Run after npm install so auth stays in place (one server for app + auth).
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const templateVite = path.join(
  __dirname,
  'node_modules',
  '@evidence-dev',
  'evidence',
  'template',
  'vite.config.js'
);

const IMPORT_LINE = `\timport evidenceAuthPlugin from '../../evidence-auth-plugin.js';\n\n`;
const PLUGINS_ORIGINAL = 'plugins: [sveltekit(), configVirtual(), queryDirectoryHmr';
const PLUGINS_PATCHED = 'plugins: [evidenceAuthPlugin(), sveltekit(), configVirtual(), queryDirectoryHmr';

if (!fs.existsSync(templateVite)) {
  console.warn('  patch-evidence-auth: Evidence template not found, skip.');
  process.exit(0);
}

let content = fs.readFileSync(templateVite, 'utf8');

if (content.includes("evidence-auth-plugin.js")) {
  console.log('  patch-evidence-auth: Auth plugin already present.');
  process.exit(0);
}

// Add import after evidenceThemes import
content = content.replace(
  "import { evidenceThemes } from '@evidence-dev/tailwind/vite-plugin';\n\n",
  "import { evidenceThemes } from '@evidence-dev/tailwind/vite-plugin';\n" + IMPORT_LINE
);

// Add plugin at start of plugins array (idempotent: only if not already there)
if (!content.includes('evidenceAuthPlugin()')) {
  content = content.replace(PLUGINS_ORIGINAL, PLUGINS_PATCHED);
}

fs.writeFileSync(templateVite, content);
console.log('  patch-evidence-auth: Applied JWT auth to Evidence template.');
