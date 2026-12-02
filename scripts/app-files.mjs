// Shared by scripts/build.mjs and test/helpers/ng.js so the browser bundle and
// the test harness load app code in exactly the same order.
import { readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function byPath(a, b) {
  if (a < b) return -1;
  return a > b ? 1 : 0;
}

/** Repo-relative, '/'-separated paths of every file under app/ with the given suffix. */
export function appFiles(root, suffix) {
  return walk(join(root, 'app'))
    .map((f) => relative(root, f).split(sep).join('/'))
    .filter((f) => f.endsWith(suffix))
    .sort(byPath);
}

/**
 * Concatenation order (plan sec 3 "Build"): every app/**\/*.module.js sorted,
 * then every other app/**\/*.js except *.spec.js, sorted.
 */
export function appScripts(root) {
  const js = appFiles(root, '.js').filter((f) => !f.endsWith('.spec.js'));
  const modules = js.filter((f) => f.endsWith('.module.js'));
  const rest = js.filter((f) => !f.endsWith('.module.js'));
  return [...modules, ...rest];
}

/** Every app/**\/*.html, keyed by repo-relative path (the $templateCache key). */
export function appTemplates(root) {
  return appFiles(root, '.html');
}
