// Usage: npm run check:ownership -- <ids joined by +> <baseRef>
//   e.g. npm run check:ownership -- W01 origin/xl/base
//        npm run check:ownership -- A1+W03 origin/xl/A1-acceptance
// Lists `git diff --name-only --no-renames $(git merge-base <baseRef> HEAD) HEAD`
// and exits 1 if any path falls outside the union of the rows' globs in
// scripts/ownership.json. Exits 2 on a usage error (unknown id, bad ref).
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function globToRegExp(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i += 1) {
    const c = glob[i];
    if (c === '*' && glob[i + 1] === '*') {
      // '**/' matches zero or more whole directories; a trailing '**' matches anything.
      if (glob[i + 2] === '/') {
        re += '(?:.*/)?';
        i += 2;
      } else {
        re += '.*';
        i += 1;
      }
    } else if (c === '*') {
      re += '[^/]*';
    } else if (c === '?') {
      re += '[^/]';
    } else {
      re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
    }
  }
  return new RegExp(`^${re}$`);
}

function isAllowed(path, rows) {
  return rows.some(
    (row) =>
      row.include.some((g) => globToRegExp(g).test(path)) &&
      !row.exclude.some((g) => globToRegExp(g).test(path)),
  );
}

function usage(msg) {
  console.error(`check:ownership: ${msg}`);
  console.error('usage: npm run check:ownership -- <ids joined by +> <baseRef>');
  process.exit(2);
}

function git(args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' });
}

function main(argv) {
  const [idArg, baseRef] = argv;
  if (!idArg || !baseRef || argv.length !== 2) usage('expected exactly two arguments');
  const table = JSON.parse(readFileSync(join(root, 'scripts/ownership.json'), 'utf8')).rows;
  const ids = idArg.split('+');
  const unknown = ids.filter((id) => !Object.hasOwn(table, id));
  if (unknown.length) usage(`unknown row id(s): ${unknown.join(', ')}`);
  let base;
  try {
    base = git(['merge-base', baseRef, 'HEAD']).trim();
  } catch {
    usage(`cannot compute merge-base of ${baseRef} and HEAD`);
  }
  const changed = git(['diff', '--name-only', '--no-renames', base, 'HEAD'])
    .split('\n')
    .filter(Boolean);
  const rows = ids.map((id) => table[id]);
  const outside = changed.filter((p) => !isAllowed(p, rows));
  if (outside.length) {
    console.error(`check:ownership FAILED for ${ids.join('+')} (merge-base ${base.slice(0, 7)}): ${outside.length} path(s) outside the owned globs:`);
    for (const p of outside) console.error(`  ${p}`);
    process.exit(1);
  }
  console.log(`check:ownership OK for ${ids.join('+')}: ${changed.length} changed path(s) since merge-base ${base.slice(0, 7)}, all owned`);
}

main(process.argv.slice(2));
