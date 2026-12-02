import { describe, it, expect } from 'vitest';
import { inject, flush, fixtures } from '@test/ng';

const FROZEN_STATES = {
  funglr: { abstract: true },
  'funglr.user': { abstract: true, url: '/user' },
  'funglr.home': { url: '/home' },
  'funglr.about': { url: '/about' },
  'funglr.contact': { url: '/contact' },
  'funglr.login': { url: '/login' },
  'funglr.signup': { url: '/signup' },
  'funglr.user.feed': { url: '/feed' },
  'funglr.user.people': { url: '/people' },
  'funglr.user.activity': { url: '/activity' },
  'funglr.user.profile': { url: '/profile/:userId' },
  'funglr.user.dashboard': { url: '/dashboard' },
};

const APP_DEPS = [
  'ui.router',
  'ui.bootstrap',
  'ngAnimate',
  'ngMessages',
  'funglr.core',
  'funglr.main',
  'funglr.auth',
  'funglr.session',
  'funglr.posts.text',
  'funglr.posts.image',
  'funglr.posts.audio',
  'funglr.comments',
  'funglr.likes',
  'funglr.activity',
  'funglr.reblog',
  'funglr.follow',
  'funglr.feed',
  'funglr.feed.controls',
  'funglr.profile',
  'funglr.dashboard',
];

// Every service registered by an app (funglr*) module reachable from 'funglr'.
function appServiceNames() {
  const seen = new Set();
  const names = new Set();
  const visit = (name) => {
    if (seen.has(name)) return;
    seen.add(name);
    const mod = angular.module(name);
    mod.requires.forEach(visit);
    if (!name.startsWith('funglr')) return;
    for (const [provider, method, args] of mod._invokeQueue) {
      if (provider !== '$provide') continue;
      if (!['factory', 'service', 'value', 'constant', 'provider'].includes(method)) continue;
      if (typeof args[0] === 'string') names.add(args[0]);
      else Object.keys(args[0]).forEach((n) => names.add(n));
    }
  };
  visit('funglr');
  return [...names].sort();
}

describe('app boot', () => {
  it('declares module funglr with the frozen dependency list', () => {
    expect(angular.module('funglr').requires).toEqual(APP_DEPS);
  });

  it('instantiates every registered app service', () => {
    const inj = inject();
    const names = appServiceNames();
    for (const core of ['fgStore', 'fgUsers', 'FgError', 'FG_COLLECTIONS', 'fgStorageAdapter', 'fgPostTypes', 'fgPosts', 'fgFeed', 'fgNav', 'fgComposer', 'fgSession', 'fgGuard', 'fgAuth', 'fgFeedQuery']) {
      expect(names).toContain(core);
    }
    for (const name of names) expect(() => inj.get(name), name).not.toThrow();
  });

  it('registers every frozen state name', () => {
    const $state = inject().get('$state');
    for (const [name, props] of Object.entries(FROZEN_STATES)) {
      const state = $state.get(name);
      expect(state, name).toBeTruthy();
      if (props.abstract) expect(state.abstract, name).toBe(true);
      if (props.url) expect(state.url, name).toBe(props.url);
    }
  });

  it('guards funglr.user with a currentUser resolve', () => {
    const state = inject().get('$state').get('funglr.user');
    expect(Object.keys(state.resolve)).toEqual(['currentUser']);
  });

  it('boots signed out to /home', () => {
    const inj = inject();
    flush(inj);
    expect(inj.get('$location').path()).toBe('/home');
    expect(inj.get('$state').current.name).toBe('funglr.home');
    expect(inj.get('fgSession').currentUserId()).toBeNull();
  });

  it('sends an unknown url to /home', () => {
    const inj = inject();
    flush(inj);
    inj.get('$location').path('/no/such/page');
    flush(inj);
    expect(inj.get('$state').current.name).toBe('funglr.home');
  });

  it('rejects a guarded state with AUTH_REQUIRED when signed out', () => {
    const inj = inject();
    flush(inj);
    const errors = [];
    inj.get('$rootScope').$on('$stateChangeError', (e, to, tp, from, fp, error) => errors.push([to.name, error]));
    inj.get('$state').go('funglr.user.feed').catch(() => {});
    flush(inj);
    expect(errors).toEqual([['funglr.user.feed', 'AUTH_REQUIRED']]);
    expect(inj.get('$state').current.name).not.toBe('funglr.user.feed');
  });

  it('enters a guarded state when signed in', () => {
    const inj = inject();
    flush(inj);
    fixtures.signIn(inj, fixtures.user(inj));
    inj.get('$state').go('funglr.user.feed');
    flush(inj);
    expect(inj.get('$state').current.name).toBe('funglr.user.feed');
  });
});
