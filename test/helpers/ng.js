// Frozen test helper (plan sec 3 "Tests"). Specs import ONLY from '@test/ng'.
//   inject(extraModules?) / inject({storage, modules?}) -> $injector
//   flush(inj)                       -> $rootScope.$digest()
//   compile(inj, html, scopeProps?)  -> jqLite element (every app/**/*.html is in $templateCache by path)
//   fixtures.user(inj, {firstname,lastname,email}?) -> user   (written directly through fgStore.insert;
//   fixtures.post(inj, type, fields?, ownerId?)     -> post    bypass fgAuth and fgPostTypes)
//     post: ownerId defaults to the signed-in user, else a new fixture user; fields.createdAt (number)
//     is kept so specs can order posts; 'image'/'audio' posts get a small default media file.
//   fixtures.signIn(inj, user)       -> fgSession.start(user.id)
//   fixtures.file(mime, sizeBytes)   -> {name, mime, size, dataUrl}
//
// How it works: on first import (once per spec file; vitest isolates files) it reads every
// vendor <script> that index.html loads from node_modules/ (non-minified twin when present),
// plus angular-mocks, plus the app sources in build order (scripts/app-files.mjs), and runs
// them in the jsdom global. Each inject() builds a fresh injector for module 'funglr' with an
// in-memory fgStorageAdapter, so nothing leaks between tests.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { appScripts, appTemplates } from '../../scripts/app-files.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

function run(relPath) {
  vm.runInThisContext(readFileSync(join(root, relPath), 'utf8'), { filename: join(root, relPath) });
}

function vendorScripts() {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const srcs = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map((m) => m[1]);
  return srcs
    .filter((src) => src.startsWith('node_modules/'))
    .map((src) => {
      const full = src.replace(/\.min\.js$/, '.js');
      return existsSync(join(root, full)) ? full : src;
    });
}

function load() {
  if (globalThis.angular && globalThis.angular.module && globalThis.__fgTestLoaded) return;
  const vendor = vendorScripts();
  const angularIndex = vendor.findIndex((src) => /\/angular\.(min\.)?js$/.test(src));
  if (angularIndex < 0) throw new Error('test/helpers/ng.js: index.html does not load angular from node_modules/');
  vendor.splice(angularIndex + 1, 0, 'node_modules/angular-mocks/angular-mocks.js');
  vendor.forEach(run);
  appScripts(root).forEach(run);
  const templates = appTemplates(root).map((p) => [p, readFileSync(join(root, p), 'utf8')]);
  globalThis.angular.module('fgTestTemplates', []).run([
    '$templateCache',
    function ($templateCache) {
      templates.forEach(([path, html]) => $templateCache.put(path, html));
    },
  ]);
  globalThis.__fgTestLoaded = true;
}

load();

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => {
      data.set(key, String(value));
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

/**
 * inject()                    fresh app, fresh in-memory storage
 * inject(['mod', fn, ...])    plus extra modules / config blocks (strings, functions or annotated arrays)
 * inject({storage})           reuse a storage object (e.g. inj.get('fgStorageAdapter')) to simulate a reload
 * inject({storage, modules})  both
 */
export function inject(arg) {
  let extra = [];
  let storage;
  if (Array.isArray(arg)) extra = arg;
  else if (typeof arg === 'string' || typeof arg === 'function') extra = [arg];
  else if (arg && typeof arg === 'object') {
    storage = arg.storage;
    extra = arg.modules || [];
  }
  const adapter = storage || memoryStorage();
  return globalThis.angular.injector([
    'ng',
    'ngMock',
    'fgTestTemplates',
    'funglr',
    [
      '$provide',
      function ($provide) {
        $provide.value('fgStorageAdapter', adapter);
      },
    ],
    ...extra,
  ]);
}

export function flush(inj) {
  inj.get('$rootScope').$digest();
}

export function compile(inj, html, scopeProps) {
  const $rootScope = inj.get('$rootScope');
  const scope = Object.assign($rootScope.$new(), scopeProps || {});
  const element = inj.get('$compile')(html)(scope);
  $rootScope.$digest();
  return element;
}

let seq = 0;

function file(mime, sizeBytes) {
  seq += 1;
  const size = sizeBytes === undefined ? 16 : sizeBytes;
  const ext = String(mime).split('/')[1] || 'bin';
  return {
    name: `file-${seq}.${ext.replace(/[^a-z0-9]/gi, '')}`,
    mime,
    size,
    dataUrl: `data:${mime};base64,${Buffer.alloc(size).toString('base64')}`,
  };
}

function user(inj, fields) {
  seq += 1;
  const f = fields || {};
  return inj.get('fgStore').insert('users', {
    firstname: f.firstname || 'Test',
    lastname: f.lastname || `User${seq}`,
    email: f.email || `user${seq}@example.test`,
    passwordHash: 'fixture-not-a-real-hash',
  });
}

function post(inj, type, fields, ownerId) {
  seq += 1;
  const f = fields || {};
  const owner = ownerId || inj.get('fgSession').currentUserId() || user(inj).id;
  const record = {
    ownerId: owner,
    type,
    title: f.title !== undefined ? f.title : `${type} post ${seq}`,
    subject: f.subject !== undefined ? f.subject : '',
    body: f.body !== undefined ? f.body : `Body of ${type} post ${seq}`,
  };
  const media = f.media || (type === 'image' ? file('image/png') : type === 'audio' ? file('audio/mpeg') : undefined);
  if (media) record.media = media;
  if (typeof f.createdAt === 'number') record.createdAt = f.createdAt;
  return inj.get('fgStore').insert('posts', record);
}

function signIn(inj, u) {
  inj.get('fgSession').start(u.id);
  flush(inj);
  return u;
}

export const fixtures = { user, post, signIn, file };
