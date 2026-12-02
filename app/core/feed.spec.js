import { describe, it, expect, vi } from 'vitest';
import { inject, fixtures } from '@test/ng';

// The core feed is tested against an identity fgFeedQuery so that it does not
// depend on whichever sort/filter implementation app/feed/controls holds.
const identityQuery = vi.fn((items) => items);
const withIdentityQuery = [
  '$provide',
  ($provide) => {
    $provide.value('fgFeedQuery', { apply: identityQuery });
  },
];

describe('fgFeed', () => {
  it("registers the core 'own' source: a user's own posts, newest first", () => {
    const inj = inject([withIdentityQuery]);
    const me = fixtures.user(inj);
    const other = fixtures.user(inj);
    const old = fixtures.post(inj, 'text', { createdAt: 1000 }, me.id);
    const recent = fixtures.post(inj, 'text', { createdAt: 3000 }, me.id);
    const middle = fixtures.post(inj, 'text', { createdAt: 2000 }, me.id);
    fixtures.post(inj, 'text', { createdAt: 4000 }, other.id);
    const items = inj.get('fgFeed').forUser(me.id);
    expect(items.map((i) => i.post.id)).toEqual([recent.id, middle.id, old.id]);
    expect(items[0]).toEqual({ post: recent, ownerName: inj.get('fgUsers').displayName(me.id), sources: ['own'] });
  });

  it('dedupes a post that several sources return and merges their names', () => {
    const inj = inject([withIdentityQuery]);
    const feed = inj.get('fgFeed');
    const me = fixtures.user(inj, { firstname: 'Me', lastname: 'Self' });
    const mine = fixtures.post(inj, 'text', { createdAt: 10 }, me.id);
    const theirs = fixtures.post(inj, 'text', { createdAt: 20 });
    feed.registerSource('spec-a', () => [mine, theirs]);
    feed.registerSource('spec-b', () => [theirs]);
    const items = feed.forUser(me.id);
    expect(items.map((i) => i.post.id)).toEqual([theirs.id, mine.id]);
    expect(items[0].sources).toEqual(['spec-a', 'spec-b']);
    expect(items[1].sources).toEqual(['own', 'spec-a']);
    expect(items[1].ownerName).toBe('Me Self');
  });

  it('passes the items and the query to fgFeedQuery.apply and returns its result', () => {
    identityQuery.mockClear();
    const inj = inject([withIdentityQuery]);
    const me = fixtures.user(inj);
    fixtures.post(inj, 'text', {}, me.id);
    const query = { sort: 'oldest', types: ['text'], source: 'own' };
    const items = inj.get('fgFeed').forUser(me.id, query);
    expect(identityQuery).toHaveBeenCalledWith(items, query);
  });

  it('rejects a duplicate source name with CONFLICT', () => {
    const feed = inject([withIdentityQuery]).get('fgFeed');
    let code;
    try {
      feed.registerSource('own', () => []);
    } catch (e) {
      code = e.code;
    }
    expect(code).toBe('CONFLICT');
  });
});
