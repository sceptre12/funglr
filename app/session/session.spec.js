import { describe, it, expect, vi } from 'vitest';
import { inject, flush, fixtures } from '@test/ng';

const KEY = 'funglr:v1:session';

describe('fgSession persistence', () => {
  it('persists under funglr:v1:session and restores after a reload', () => {
    const inj = inject();
    const user = fixtures.user(inj);
    inj.get('fgSession').start(user.id);
    const storage = inj.get('fgStorageAdapter');
    expect(JSON.parse(storage.getItem(KEY))).toEqual({ userId: user.id });

    const inj2 = inject({ storage });
    flush(inj2);
    const session = inj2.get('fgSession');
    expect(session.currentUserId()).toBe(user.id);
    expect(session.currentUser()).toEqual(user);
    expect(inj2.get('$rootScope').currentUser).toEqual(user);
  });

  it('end() clears the key and the signed-in user', () => {
    const inj = inject();
    const user = fixtures.user(inj);
    const session = inj.get('fgSession');
    session.start(user.id);
    session.end();
    expect(inj.get('fgStorageAdapter').getItem(KEY)).toBeNull();
    expect(session.currentUserId()).toBeNull();
    expect(inj.get('$rootScope').currentUser).toBeNull();
  });

  it('clears a restored session whose user was deleted', () => {
    const inj = inject();
    const user = fixtures.user(inj);
    inj.get('fgSession').start(user.id);
    inj.get('fgStore').remove('users', user.id);
    const storage = inj.get('fgStorageAdapter');

    const inj2 = inject({ storage });
    flush(inj2);
    expect(inj2.get('fgSession').currentUserId()).toBeNull();
    expect(inj2.get('$rootScope').currentUser).toBeNull();
    expect(storage.getItem(KEY)).toBeNull();
  });

  it('currentUser() returns null and clears the session when the user was deleted live', () => {
    const inj = inject();
    const user = fixtures.user(inj);
    const session = inj.get('fgSession');
    session.start(user.id);
    inj.get('fgStore').remove('users', user.id);
    expect(session.currentUser()).toBeNull();
    expect(session.currentUserId()).toBeNull();
    expect(inj.get('fgStorageAdapter').getItem(KEY)).toBeNull();
    expect(inj.get('$rootScope').currentUser).toBeNull();
  });

  it('treats corrupt JSON as signed out and removes the key', () => {
    const inj = inject();
    const storage = inj.get('fgStorageAdapter');
    storage.setItem(KEY, '{not json');
    const inj2 = inject({ storage });
    expect(inj2.get('fgSession').currentUserId()).toBeNull();
    expect(storage.getItem(KEY)).toBeNull();
  });

  it('returnTo is consumed once', () => {
    const session = inject().get('fgSession');
    expect(session.consumeReturnTo()).toBeNull();
    session.setReturnTo('funglr.user.feed', { a: '1' });
    expect(session.consumeReturnTo()).toEqual({ state: 'funglr.user.feed', params: { a: '1' } });
    expect(session.consumeReturnTo()).toBeNull();
  });
});

describe('fgGuard', () => {
  it('rejects with AUTH_REQUIRED when signed out', () => {
    const inj = inject();
    const spy = vi.fn();
    inj.get('fgGuard').requireUser().catch(spy);
    flush(inj);
    expect(spy).toHaveBeenCalledWith('AUTH_REQUIRED');
  });

  it('resolves the user when signed in', () => {
    const inj = inject();
    const user = fixtures.user(inj);
    fixtures.signIn(inj, user);
    const spy = vi.fn();
    inj.get('fgGuard').requireUser().then(spy);
    flush(inj);
    expect(spy).toHaveBeenCalledWith(user);
  });
});

describe('AUTH_REQUIRED redirect', () => {
  it('real flow: signed-out navigation to a user state lands on login and remembers the target', () => {
    const inj = inject();
    const $state = inj.get('$state');
    $state.go('funglr.user.feed', { x: '1' });
    flush(inj);
    expect($state.current.name).toBe('funglr.login');
    const back = inj.get('fgSession').consumeReturnTo();
    expect(back.state).toBe('funglr.user.feed');
    expect(back.params).toBeDefined();
  });

  it('calls setReturnTo then $state.go on AUTH_REQUIRED', () => {
    const inj = inject();
    const order = [];
    vi.spyOn(inj.get('fgSession'), 'setReturnTo').mockImplementation(() => order.push('set'));
    vi.spyOn(inj.get('$state'), 'go').mockImplementation(() => order.push('go'));
    inj.get('$rootScope').$broadcast('$stateChangeError', { name: 'funglr.user.feed' }, { a: 1 }, {}, {}, 'AUTH_REQUIRED');
    expect(order).toEqual(['set', 'go']);
    expect(inj.get('fgSession').setReturnTo).toHaveBeenCalledWith('funglr.user.feed', { a: 1 });
    expect(inj.get('$state').go).toHaveBeenCalledWith('funglr.login');
  });

  it('does not redirect on other errors', () => {
    const inj = inject();
    const go = vi.spyOn(inj.get('$state'), 'go').mockImplementation(() => {});
    inj.get('$rootScope').$broadcast('$stateChangeError', { name: 'funglr.user.feed' }, {}, {}, {}, 'BOOM');
    expect(go).not.toHaveBeenCalled();
  });
});
