import { describe, it, expect } from 'vitest';
import { inject, flush, compile, fixtures } from '@test/ng';

function codeOf(fn) {
  try {
    fn();
  } catch (e) {
    return e.code;
  }
  return 'no error';
}

function setup() {
  const inj = inject();
  const me = fixtures.signIn(inj, fixtures.user(inj));
  const other = fixtures.user(inj);
  return { inj, me, other, fgFollow: inj.get('fgFollow'), store: inj.get('fgStore') };
}

describe('fgFollow', () => {
  it('follow records the signed-in user as follower of the other user', () => {
    const { me, other, fgFollow, store } = setup();
    fgFollow.follow(other.id);
    const rows = store.list('follows');
    expect(rows).toHaveLength(1);
    expect(rows[0].followerId).toBe(me.id);
    expect(rows[0].followeeId).toBe(other.id);
  });

  it('follow is idempotent: following twice leaves one record', () => {
    const { other, fgFollow, store } = setup();
    fgFollow.follow(other.id);
    fgFollow.follow(other.id);
    expect(store.list('follows')).toHaveLength(1);
  });

  it('following yourself is FORBIDDEN and stores nothing', () => {
    const { me, fgFollow, store } = setup();
    expect(codeOf(() => fgFollow.follow(me.id))).toBe('FORBIDDEN');
    expect(store.list('follows')).toHaveLength(0);
  });

  it('follow is FORBIDDEN when signed out and NOT_FOUND for an unknown user', () => {
    const inj = inject();
    const other = fixtures.user(inj);
    const fgFollow = inj.get('fgFollow');
    expect(codeOf(() => fgFollow.follow(other.id))).toBe('FORBIDDEN');
    fixtures.signIn(inj, fixtures.user(inj));
    expect(codeOf(() => fgFollow.follow('nobody'))).toBe('NOT_FOUND');
  });

  it('unfollow actually removes the follow and leaves other follows alone', () => {
    const { inj, other, fgFollow, store } = setup();
    const third = fixtures.user(inj);
    fgFollow.follow(other.id);
    fgFollow.follow(third.id);
    expect(fgFollow.unfollow(other.id)).toBe(true);
    expect(store.list('follows')).toHaveLength(1);
    expect(fgFollow.isFollowing(other.id)).toBe(false);
    expect(fgFollow.isFollowing(third.id)).toBe(true);
    expect(fgFollow.unfollow(other.id)).toBe(false);
  });

  it('isFollowing reflects the current state, for the signed-in user and for explicit pairs', () => {
    const { me, other, fgFollow } = setup();
    expect(fgFollow.isFollowing(other.id)).toBe(false);
    fgFollow.follow(other.id);
    expect(fgFollow.isFollowing(other.id)).toBe(true);
    expect(fgFollow.isFollowing(me.id, other.id)).toBe(true);
    expect(fgFollow.isFollowing(other.id, me.id)).toBe(false);
  });

  it('followeesOf lists who a user follows', () => {
    const { inj, me, other, fgFollow } = setup();
    const third = fixtures.user(inj);
    fgFollow.follow(other.id);
    fgFollow.follow(third.id);
    expect(fgFollow.followeesOf(me.id).sort()).toEqual([other.id, third.id].sort());
    expect(fgFollow.followeesOf(other.id)).toEqual([]);
  });

  it('followersOf lists who follows a user', () => {
    const { inj, me, other, fgFollow } = setup();
    fgFollow.follow(other.id);
    const third = fixtures.signIn(inj, fixtures.user(inj));
    fgFollow.follow(other.id);
    expect(fgFollow.followersOf(other.id).sort()).toEqual([me.id, third.id].sort());
    expect(fgFollow.followersOf(me.id)).toEqual([]);
  });
});

describe('People page', () => {
  it('registers state funglr.user.people and the People nav entry for signed-in users', () => {
    const inj = inject();
    const state = inj.get('$state').get('funglr.user.people');
    expect(state.url).toBe('/people');
    const entry = inj.get('fgNav').list('user').find((e) => e.label === 'People');
    expect(entry).toBeTruthy();
    expect(entry.state).toBe('funglr.user.people');
  });

  it('lists other users (not yourself) with working Follow and Unfollow buttons', () => {
    const { inj, other, fgFollow } = setup();
    const el = compile(inj, '<div ng-controller="FgPeopleCtrl as people"><div ng-include="\'app/follow/people.html\'"></div></div>');
    expect(el.find('li')).toHaveLength(1);
    expect(el.text()).toContain(inj.get('fgUsers').displayName(other.id));
    expect(el[0].querySelector('.fg-unfollow-btn')).toBeNull();

    el[0].querySelector('.fg-follow-btn').click();
    flush(inj);
    expect(fgFollow.isFollowing(other.id)).toBe(true);
    expect(el[0].querySelector('.fg-follow-btn')).toBeNull();

    el[0].querySelector('.fg-unfollow-btn').click();
    flush(inj);
    expect(fgFollow.isFollowing(other.id)).toBe(false);
    expect(el[0].querySelector('.fg-follow-btn')).not.toBeNull();
  });
});
