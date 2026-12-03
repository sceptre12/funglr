import { describe, it, expect } from 'vitest';
import { inject, flush, compile, fixtures } from '@test/ng';

function setup() {
  const inj = inject();
  const me = fixtures.signIn(inj, fixtures.user(inj));
  const other = fixtures.user(inj);
  return { inj, me, other, fgFollow: inj.get('fgFollow'), feed: inj.get('fgFeed') };
}

function ids(items) {
  return items.map((i) => i.post.id);
}

function page(inj) {
  return compile(inj, '<div ng-controller="FgFeedCtrl as feed"><div ng-include="\'app/feed/feed.html\'"></div></div>');
}

describe('feed source "following"', () => {
  it('is registered and backed by fgFollow.followeesOf', () => {
    const { inj, me, other, fgFollow, feed } = setup();
    const post = fixtures.post(inj, 'text', {}, other.id);
    expect(ids(feed.forUser(me.id))).toEqual([]);
    fgFollow.follow(other.id);
    const items = feed.forUser(me.id);
    expect(ids(items)).toEqual([post.id]);
    expect(items[0].sources).toEqual(['following']);
    expect(items[0].ownerName).toBe(inj.get('fgUsers').displayName(other.id));
    // registering the same name again proves it already exists
    let code;
    try {
      feed.registerSource('following', () => []);
    } catch (e) {
      code = e.code;
    }
    expect(code).toBe('CONFLICT');
  });

  it('follows exactly the users in fgFollow.followeesOf, not everybody', () => {
    const { inj, me, other, fgFollow, feed } = setup();
    const stranger = fixtures.user(inj);
    fixtures.post(inj, 'text', {}, stranger.id);
    const mine = fixtures.post(inj, 'text', {}, me.id);
    const theirs = fixtures.post(inj, 'text', {}, other.id);
    fgFollow.follow(other.id);
    expect(ids(feed.forUser(me.id)).sort()).toEqual([mine.id, theirs.id].sort());
  });

  it("a followee's post appears and disappears after unfollow", () => {
    const { inj, me, other, fgFollow, feed } = setup();
    const post = fixtures.post(inj, 'text', {}, other.id);
    fgFollow.follow(other.id);
    expect(ids(feed.forUser(me.id))).toContain(post.id);
    fgFollow.unfollow(other.id);
    expect(ids(feed.forUser(me.id))).not.toContain(post.id);
  });

  it('shows no duplicate posts, and merges source tags for own posts', () => {
    const { inj, me, other, fgFollow, feed } = setup();
    fgFollow.follow(other.id);
    const a = fixtures.post(inj, 'text', {}, other.id);
    const b = fixtures.post(inj, 'text', {}, other.id);
    feed.registerSource('spec-dup', () => [a]);
    const list = ids(feed.forUser(me.id));
    expect(list).toHaveLength(2);
    expect(new Set(list).size).toBe(2);
    expect(list.sort()).toEqual([a.id, b.id].sort());
    expect(feed.forUser(me.id).find((i) => i.post.id === a.id).sources).toEqual(['following', 'spec-dup']);
  });
});

describe('feed page funglr.user.feed', () => {
  it('registers the state at /feed and the Dashboard nav entry for signed-in users', () => {
    const inj = inject();
    const state = inj.get('$state').get('funglr.user.feed');
    expect(state.url).toBe('/feed');
    const entry = inj.get('fgNav').list('user').find((e) => e.label === 'Dashboard');
    expect(entry).toBeTruthy();
    expect(entry.state).toBe('funglr.user.feed');
  });

  it('renders the composer bar, the controls slot, and an empty state when there is nothing', () => {
    const { inj } = setup();
    const el = page(inj);
    expect(el[0].querySelector('fg-composer-bar')).not.toBeNull();
    const slot = el[0].querySelector('fg-feed-controls');
    expect(slot).not.toBeNull();
    expect(slot.hasAttribute('query')).toBe(true);
    expect(slot.hasAttribute('on-change')).toBe(true);
    expect(el[0].querySelector('.fg-feed-empty')).not.toBeNull();
    expect(el[0].querySelector('fg-post-card')).toBeNull();
  });

  it('renders one post card per feed item and hides the empty state', () => {
    const { inj, me, other, fgFollow } = setup();
    fixtures.post(inj, 'text', { title: 'Mine' }, me.id);
    fixtures.post(inj, 'text', { title: 'Theirs' }, other.id);
    fgFollow.follow(other.id);
    const el = page(inj);
    expect(el[0].querySelectorAll('fg-post-card')).toHaveLength(2);
    expect(el[0].querySelector('.fg-feed-empty')).toBeNull();
  });

  it('refreshes live via fgStore.subscribe: a new followee post appears, unfollow removes it', () => {
    const { inj, other, fgFollow } = setup();
    fgFollow.follow(other.id);
    const el = page(inj);
    expect(el[0].querySelectorAll('fg-post-card')).toHaveLength(0);
    fixtures.post(inj, 'text', {}, other.id);
    flush(inj);
    expect(el[0].querySelectorAll('fg-post-card')).toHaveLength(1);
    expect(el[0].querySelector('.fg-feed-empty')).toBeNull();
    fgFollow.unfollow(other.id);
    flush(inj);
    expect(el[0].querySelectorAll('fg-post-card')).toHaveLength(0);
    expect(el[0].querySelector('.fg-feed-empty')).not.toBeNull();
  });

  it('never lists a post twice on the page', () => {
    const { inj, other, fgFollow } = setup();
    fgFollow.follow(other.id);
    const post = fixtures.post(inj, 'text', {}, other.id);
    inj.get('fgFeed').registerSource('spec-dup', () => [post]);
    const el = page(inj);
    expect(el[0].querySelectorAll('fg-post-card')).toHaveLength(1);
  });

  it('stops listening to the store when the page scope is destroyed', () => {
    const { inj, other, fgFollow } = setup();
    fgFollow.follow(other.id);
    const el = page(inj);
    el.scope().$destroy();
    fixtures.post(inj, 'text', {}, other.id);
    flush(inj);
    expect(el[0].querySelectorAll('fg-post-card')).toHaveLength(0);
  });
});
