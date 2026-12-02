// Build: concatenate app JS into build/js/main.js and compile
// styles/sass/main.scss into build/css/main.css.
// Exits non-zero on any sass error, warning or deprecation.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';
import { appScripts } from './app-files.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function buildJs() {
  const files = appScripts(root);
  const body = files
    .map((f) => `/* ${f} */\n${readFileSync(join(root, f), 'utf8').trimEnd()}\n;`)
    .join('\n');
  mkdirSync(join(root, 'build/js'), { recursive: true });
  writeFileSync(join(root, 'build/js/main.js'), body + '\n');
  return files.length;
}

function buildCss() {
  const warnings = [];
  const logger = {
    warn(message, options) {
      const where = options.span
        ? ` (${options.span.url ? fileURLToPath(options.span.url) : 'stdin'}:${options.span.start.line + 1})`
        : '';
      const kind = options.deprecation ? `deprecation${options.deprecationType ? ' ' + options.deprecationType.id : ''}` : 'warning';
      warnings.push(`sass ${kind}: ${message}${where}`);
    },
    debug(message) {
      warnings.push(`sass @debug: ${message}`);
    },
  };
  const result = sass.compile(join(root, 'styles/sass/main.scss'), {
    style: 'expanded',
    logger,
    // Quiet nothing: every warning, including dependency ones, fails the build.
    quietDeps: false,
    verbose: true,
  });
  if (warnings.length) {
    for (const w of warnings) console.error(w);
    throw new Error(`sass produced ${warnings.length} warning(s); the build allows none`);
  }
  mkdirSync(join(root, 'build/css'), { recursive: true });
  writeFileSync(join(root, 'build/css/main.css'), result.css + '\n');
}

try {
  const count = buildJs();
  buildCss();
  console.log(`build OK: build/js/main.js (${count} files), build/css/main.css (0 sass warnings)`);
} catch (err) {
  console.error(`build FAILED: ${err.message}`);
  process.exit(1);
}
