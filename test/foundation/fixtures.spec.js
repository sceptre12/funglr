import { describe, it, expect } from 'vitest';
import { inject, flush, fixtures } from '@test/ng';

// fgAuth is replaced by a throwing stub and no post type is registered for 'spec-type',
// so these pass whatever app/auth and app/posts/* hold on a sibling branch.
const stubAuth = [
  '$provide',
  ($provide) => {
    const notImplemented = () => {
      throw new Error('NOT_IMPLEMENTED');
    };
    $provide.value('fgAuth', { register: notImplemented, login: notImplemented, logout: notImplemented });
  },
];

describe('fixtures (auth is a stub)', () => {
  it('user writes a user record directly to the store', () => {
    const inj = inject([stubAuth]);
    const u = fixtures.user(inj, { firstname: 'Ann', lastname: 'Lee', email: 'ann@example.test' });
    expect(u).toMatchObject({ firstname: 'Ann', lastname: 'Lee', email: 'ann@example.test' });
    expect(typeof u.passwordHash).toBe('string');
    expect(inj.get('fgUsers').get(u.id)).toEqual(u);
    expect(fixtures.user(inj).email).not.toBe(fixtures.user(inj).email);
  });

  it('signIn starts the session and syncs $rootScope.currentUser', () => {
    const inj = inject([stubAuth]);
    const u = fixtures.user(inj);
    expect(fixtures.signIn(inj, u)).toBe(u);
    flush(inj);
    expect(inj.get('fgSession').currentUserId()).toBe(u.id);
    expect(inj.get('$rootScope').currentUser).toEqual(u);
  });

  it('post writes a post of any type directly, owned by the given or signed-in user', () => {
    const inj = inject([stubAuth]);
    const a = fixtures.user(inj);
    const p1 = fixtures.post(inj, 'spec-type', { title: 'T', body: 'B' }, a.id);
    expect(p1).toMatchObject({ ownerId: a.id, type: 'spec-type', title: 'T', body: 'B' });
    expect(inj.get('fgPosts').get(p1.id)).toEqual(p1);
    const b = fixtures.signIn(inj, fixtures.user(inj));
    expect(fixtures.post(inj, 'spec-type').ownerId).toBe(b.id);
  });

  it('post without an owner or session creates an owner', () => {
    const inj = inject([stubAuth]);
    const p = fixtures.post(inj, 'spec-type');
    expect(inj.get('fgUsers').get(p.ownerId)).not.toBeNull();
  });

  it('file builds a media record of the requested mime and size', () => {
    const f = fixtures.file('audio/mpeg', 2048);
    expect(f).toMatchObject({ mime: 'audio/mpeg', size: 2048 });
    expect(f.name).toMatch(/\.mpeg$/);
    expect(f.dataUrl.startsWith('data:audio/mpeg;base64,')).toBe(true);
  });

  it('inject({storage}) sees what an earlier injector wrote (reload)', () => {
    const inj = inject([stubAuth]);
    const u = fixtures.user(inj);
    const again = inject({ storage: inj.get('fgStorageAdapter') });
    expect(again.get('fgUsers').get(u.id)).toEqual(u);
  });
});
