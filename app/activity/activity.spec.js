import { describe, it, expect } from 'vitest';
import { inject, compile, flush, fixtures } from '@test/ng';

const VIEW = '<div ng-controller="fgActivityCtrl as vm"><div ng-include="\'app/activity/activity.html\'"></div></div>';

function setup() {
  const inj = inject();
  const me = fixtures.signIn(inj, fixtures.user(inj, { firstname: 'Me', lastname: 'Owner' }));
  return { inj, me };
}

function likeAs(inj, user, post, createdAt) {
  return inj.get('fgStore').insert('likes', { postId: post.id, userId: user.id, createdAt });
}

describe('activity', () => {
  it('registers the funglr.user.activity state at /activity', () => {
    const { inj } = setup();
    const state = inj.get('$state').get('funglr.user.activity');
    expect(state).toBeTruthy();
    expect(state.url).toBe('/activity');
    expect(state.templateUrl).toBe('app/activity/activity.html');
  });

  it('provides an "Activity" nav item for signed-in users', () => {
    const { inj } = setup();
    const entry = inj.get('fgNav').list('user').find((e) => e.label === 'Activity');
    expect(entry).toMatchObject({ state: 'funglr.user.activity', section: 'user' });
  });

  it('renders likes received newest first as "<name> liked <title>"', () => {
    const { inj, me } = setup();
    const ann = fixtures.user(inj, { firstname: 'Ann', lastname: 'Lee' });
    const bob = fixtures.user(inj, { firstname: 'Bob', lastname: 'Ray' });
    const p1 = fixtures.post(inj, 'text', { title: 'First' }, me.id);
    const p2 = fixtures.post(inj, 'text', { title: 'Second' }, me.id);
    likeAs(inj, ann, p1, 1000);
    likeAs(inj, bob, p2, 3000);
    likeAs(inj, bob, p1, 2000);
    const el = compile(inj, VIEW);
    const texts = [].map.call(el[0].querySelectorAll('.fg-activity-item'), (n) => n.textContent.trim());
    expect(texts).toEqual(['Bob Ray liked Second', 'Bob Ray liked First', 'Ann Lee liked First']);
  });

  it('ignores likes on other users\' posts and shows an empty state', () => {
    const { inj } = setup();
    const other = fixtures.user(inj);
    const post = fixtures.post(inj, 'text', { title: 'Theirs' }, other.id);
    likeAs(inj, other, post, 1000);
    const el = compile(inj, VIEW);
    expect(el[0].querySelectorAll('.fg-activity-item').length).toBe(0);
    expect(el.text()).toContain('No likes yet');
  });

  it('is driven by fgLikes.receivedBy for the current user', () => {
    const { inj, me } = setup();
    const likes = inj.get('fgLikes');
    const calls = [];
    const original = likes.receivedBy;
    likes.receivedBy = (uid) => {
      calls.push(uid);
      return original(uid);
    };
    const post = fixtures.post(inj, 'text', { title: 'Mine' }, me.id);
    const el = compile(inj, VIEW);
    expect(calls).toContain(me.id);
    const fan = fixtures.user(inj, { firstname: 'Fan', lastname: 'One' });
    likeAs(inj, fan, post, 5000);
    flush(inj);
    expect(el.text()).toContain('Fan One liked Mine');
  });
});
