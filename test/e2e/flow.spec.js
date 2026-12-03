import { describe, it, expect } from 'vitest';
import { inject, flush, compile, fixtures } from '@test/ng';

const PW = 'secret-pass-1';

function codeOf(fn) {
  try {
    fn();
  } catch (err) {
    return err && err.code;
  }
  return null;
}

// One shared world: A and B registered, A signed in, with a text, an image and an audio post.
function world() {
  const inj = inject();
  const auth = inj.get('fgAuth');
  const a = auth.register({ firstname: 'Ann', lastname: 'Author', email: 'ann@example.test', password: PW });
  const b = auth.register({ firstname: 'Bob', lastname: 'Reader', email: 'bob@example.test', password: PW });
  auth.login('ann@example.test', PW);
  flush(inj);
  const posts = inj.get('fgPosts');
  const text = posts.create('text', { title: 'Hello', subject: '', body: 'First words' });
  const image = posts.create('image', { title: 'Pic', subject: '', body: '', media: fixtures.file('image/png', 1024) });
  const audio = posts.create('audio', { title: 'Tune', subject: '', body: '', media: fixtures.file('audio/mpeg', 2048) });
  return { inj, a, b, text, image, audio };
}

function asUser(inj, email) {
  inj.get('fgAuth').logout();
  inj.get('fgAuth').login(email, PW);
  flush(inj);
}

describe('e2e flow: accounts and session', () => {
  it('signs up A and B with distinct ids and logs in', () => {
    const { inj, a, b } = world();
    expect(a.id).not.toBe(b.id);
    expect(a.passwordHash).not.toBe(PW);
    expect(inj.get('fgSession').currentUserId()).toBe(a.id);
    expect(inj.get('$rootScope').currentUser.id).toBe(a.id);
  });

  it('is still signed in after a reload (new injector, same storage)', () => {
    const { inj, a, text } = world();
    const inj2 = inject({ storage: inj.get('fgStorageAdapter') });
    flush(inj2);
    expect(inj2.get('fgSession').currentUserId()).toBe(a.id);
    expect(inj2.get('$rootScope').currentUser.id).toBe(a.id);
    expect(inj2.get('fgPosts').get(text.id)).toBeTruthy();
  });

  it('rejects wrong password with AUTH and duplicate email with CONFLICT', () => {
    const { inj } = world();
    const auth = inj.get('fgAuth');
    expect(codeOf(() => auth.login('ann@example.test', 'nope-nope'))).toBe('AUTH');
    expect(codeOf(() => auth.register({ firstname: 'X', lastname: 'Y', email: 'ann@example.test', password: PW }))).toBe('CONFLICT');
  });
});

describe('e2e flow: posts', () => {
  it('creates a text, an image and an audio post owned by A', () => {
    const { inj, a, text, image, audio } = world();
    expect([text.type, image.type, audio.type]).toEqual(['text', 'image', 'audio']);
    [text, image, audio].forEach((p) => expect(p.ownerId).toBe(a.id));
    expect(image.media.mime).toBe('image/png');
    expect(audio.media.mime).toBe('audio/mpeg');
    expect(inj.get('fgPosts').listByOwner(a.id)).toHaveLength(3);
  });

  it('rejects invalid posts with VALIDATION and signed-out creation with FORBIDDEN', () => {
    const { inj } = world();
    const posts = inj.get('fgPosts');
    expect(codeOf(() => posts.create('text', { title: '', body: '' }))).toBe('VALIDATION');
    expect(codeOf(() => posts.create('image', { title: 'x', media: fixtures.file('audio/mpeg', 10) }))).toBe('VALIDATION');
    expect(codeOf(() => posts.create('audio', { title: 'x', media: fixtures.file('audio/mpeg', 2 * 1024 * 1024) }))).toBe('VALIDATION');
    inj.get('fgAuth').logout();
    expect(codeOf(() => posts.create('text', { title: 't', body: 'b' }))).toBe('FORBIDDEN');
  });
});

describe('e2e flow: comments, likes, follow, reblog', () => {
  it('B comments on A\'s post and the comment is listed', () => {
    const { inj, b, text } = world();
    asUser(inj, 'bob@example.test');
    const c = inj.get('fgComments').add(text.id, '  nice one  ');
    expect(c.authorId).toBe(b.id);
    expect(c.body).toBe('nice one');
    expect(inj.get('fgComments').list(text.id).map((x) => x.id)).toEqual([c.id]);
  });

  it('B likes A\'s post: count, isLiked, idempotent, unlike', () => {
    const { inj, text } = world();
    asUser(inj, 'bob@example.test');
    const likes = inj.get('fgLikes');
    likes.like(text.id);
    likes.like(text.id);
    expect(likes.count(text.id)).toBe(1);
    expect(likes.isLiked(text.id)).toBe(true);
    expect(likes.unlike(text.id)).toBe(true);
    expect(likes.count(text.id)).toBe(0);
  });

  it('B follows A (idempotent, not self) and B\'s feed shows A\'s posts tagged following', () => {
    const { inj, a, b, text, image, audio } = world();
    asUser(inj, 'bob@example.test');
    const follow = inj.get('fgFollow');
    expect(codeOf(() => follow.follow(b.id))).toBe('FORBIDDEN');
    follow.follow(a.id);
    follow.follow(a.id);
    expect(follow.isFollowing(a.id)).toBe(true);
    expect(follow.followeesOf(b.id)).toEqual([a.id]);
    expect(follow.followersOf(a.id)).toEqual([b.id]);
    const feed = inj.get('fgFeed').forUser(b.id);
    expect(feed.map((i) => i.post.id).sort()).toEqual([text.id, image.id, audio.id].sort());
    feed.forEach((i) => {
      expect(i.sources).toContain('following');
      expect(i.ownerName).toBe('Ann Author');
    });
  });

  it('without following, B\'s feed does not show A\'s posts; unfollow removes them again', () => {
    const { inj, a, b } = world();
    asUser(inj, 'bob@example.test');
    expect(inj.get('fgFeed').forUser(b.id)).toHaveLength(0);
    inj.get('fgFollow').follow(a.id);
    expect(inj.get('fgFeed').forUser(b.id)).toHaveLength(3);
    expect(inj.get('fgFollow').unfollow(a.id)).toBe(true);
    expect(inj.get('fgFeed').forUser(b.id)).toHaveLength(0);
  });

  it('B reblogs A\'s post: it carries the reblogs tag; reblogging own post is FORBIDDEN', () => {
    const { inj, a, b, text } = world();
    asUser(inj, 'bob@example.test');
    const reblogs = inj.get('fgReblogs');
    reblogs.reblog(text.id);
    expect(reblogs.isReblogged(text.id)).toBe(true);
    expect(reblogs.count(text.id)).toBe(1);
    const item = inj.get('fgFeed').forUser(b.id).find((i) => i.post.id === text.id);
    expect(item.sources).toContain('reblogs');
    asUser(inj, 'ann@example.test');
    expect(codeOf(() => reblogs.reblog(text.id))).toBe('FORBIDDEN');
    expect(a.id).toBeTruthy();
  });

  it('A\'s activity shows B\'s like (fgLikes.receivedBy and the activity view)', () => {
    const { inj, a, b, text } = world();
    asUser(inj, 'bob@example.test');
    inj.get('fgLikes').like(text.id);
    asUser(inj, 'ann@example.test');
    const received = inj.get('fgLikes').receivedBy(a.id);
    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({ postId: text.id, userId: b.id });

    const el = compile(inj, '<div ng-controller="fgActivityCtrl as vm"><div ng-include="\'app/activity/activity.html\'"></div></div>');
    flush(inj);
    expect(el.text()).toContain('Bob Reader liked Hello');
  });
});

describe('e2e flow: sort and filter the feed', () => {
  function followedWorld() {
    const w = world();
    asUser(w.inj, 'bob@example.test');
    w.inj.get('fgFollow').follow(w.a.id);
    w.inj.get('fgReblogs').reblog(w.image.id);
    return w;
  }

  it('sorts newest first by default and oldest first on request', () => {
    const { inj, b, text, image, audio } = followedWorld();
    const feed = inj.get('fgFeed');
    expect(feed.forUser(b.id).map((i) => i.post.id)).toEqual([audio.id, image.id, text.id]);
    expect(feed.forUser(b.id, { sort: 'newest' }).map((i) => i.post.id)).toEqual([audio.id, image.id, text.id]);
    expect(feed.forUser(b.id, { sort: 'oldest' }).map((i) => i.post.id)).toEqual([text.id, image.id, audio.id]);
  });

  it('filters by type', () => {
    const { inj, b, text, image, audio } = followedWorld();
    const feed = inj.get('fgFeed');
    expect(feed.forUser(b.id, { sort: 'newest', types: ['image'] }).map((i) => i.post.id)).toEqual([image.id]);
    expect(feed.forUser(b.id, { sort: 'oldest', types: ['text', 'audio'] }).map((i) => i.post.id)).toEqual([text.id, audio.id]);
  });

  it('filters by source following and reblogs', () => {
    const { inj, b, text, image, audio } = followedWorld();
    const feed = inj.get('fgFeed');
    expect(feed.forUser(b.id, { source: 'following' }).map((i) => i.post.id)).toEqual([audio.id, image.id, text.id]);
    expect(feed.forUser(b.id, { source: 'reblogs' }).map((i) => i.post.id)).toEqual([image.id]);
    expect(feed.forUser(b.id, { source: 'own' })).toEqual([]);
    expect(feed.forUser(b.id, { source: 'all' })).toHaveLength(3);
  });

  it('fgFeedQuery.apply combines sort, types and source', () => {
    const { inj, b, text, image } = followedWorld();
    const items = inj.get('fgFeed').forUser(b.id);
    const out = inj.get('fgFeedQuery').apply(items, { sort: 'oldest', types: ['text', 'image'], source: 'following' });
    expect(out.map((i) => i.post.id)).toEqual([text.id, image.id]);
    expect(inj.get('fgFeedQuery').apply(items, { sort: 'newest', types: ['image'], source: 'reblogs' }).map((i) => i.post.id)).toEqual([image.id]);
  });
});

describe('e2e flow: delete cascade', () => {
  function engaged() {
    const w = world();
    asUser(w.inj, 'bob@example.test');
    w.inj.get('fgComments').add(w.text.id, 'comment on text');
    w.inj.get('fgLikes').like(w.text.id);
    w.inj.get('fgReblogs').reblog(w.text.id);
    w.inj.get('fgComments').add(w.image.id, 'comment on image');
    w.inj.get('fgLikes').like(w.image.id);
    asUser(w.inj, 'ann@example.test');
    return w;
  }

  it('A deleting their own post removes its comments, likes and reblogs and nothing else', () => {
    const { inj, text, image } = engaged();
    const store = inj.get('fgStore');
    expect(inj.get('fgPosts').remove(text.id)).toBeTruthy();
    expect(inj.get('fgPosts').get(text.id)).toBeNull();
    expect(store.list('comments', (c) => c.postId === text.id)).toHaveLength(0);
    expect(store.list('likes', (l) => l.postId === text.id)).toHaveLength(0);
    expect(store.list('reblogs', (r) => r.postId === text.id)).toHaveLength(0);
    expect(store.list('comments', (c) => c.postId === image.id)).toHaveLength(1);
    expect(store.list('likes', (l) => l.postId === image.id)).toHaveLength(1);
  });

  it('a deleted post disappears from B\'s feed and from A\'s received likes', () => {
    const { inj, a, b, text } = engaged();
    inj.get('fgPosts').remove(text.id);
    expect(inj.get('fgLikes').receivedBy(a.id).every((l) => l.postId !== text.id)).toBe(true);
    asUser(inj, 'bob@example.test');
    expect(inj.get('fgFeed').forUser(b.id).some((i) => i.post.id === text.id)).toBe(false);
  });

  it('B cannot delete A\'s post (FORBIDDEN)', () => {
    const { inj, text } = engaged();
    asUser(inj, 'bob@example.test');
    expect(codeOf(() => inj.get('fgPosts').remove(text.id))).toBe('FORBIDDEN');
    expect(inj.get('fgPosts').get(text.id)).toBeTruthy();
  });
});

describe('e2e flow: log out and guards', () => {
  it('logout ends the session, also across a reload', () => {
    const { inj } = world();
    inj.get('fgAuth').logout();
    flush(inj);
    expect(inj.get('fgSession').currentUserId()).toBeNull();
    expect(inj.get('$rootScope').currentUser).toBeNull();
    const inj2 = inject({ storage: inj.get('fgStorageAdapter') });
    flush(inj2);
    expect(inj2.get('fgSession').currentUserId()).toBeNull();
  });

  it('fgGuard.requireUser rejects with AUTH_REQUIRED after logout', () => {
    const { inj } = world();
    inj.get('fgAuth').logout();
    let reason;
    inj.get('fgGuard').requireUser().catch((r) => {
      reason = r;
    });
    flush(inj);
    expect(reason).toBe('AUTH_REQUIRED');
  });

  it('navigating to a funglr.user.* state after logout ends on funglr.login and remembers the target', () => {
    const { inj } = world();
    inj.get('fgAuth').logout();
    flush(inj);
    const $state = inj.get('$state');
    $state.go('funglr.user.dashboard');
    flush(inj);
    expect($state.current.name).toBe('funglr.login');
    expect(inj.get('fgSession').consumeReturnTo().state).toBe('funglr.user.dashboard');
  });

  it('a signed-in user can reach a guarded state', () => {
    const { inj } = world();
    const $state = inj.get('$state');
    $state.go('funglr.user.feed');
    flush(inj);
    expect($state.current.name).toBe('funglr.user.feed');
  });
});
