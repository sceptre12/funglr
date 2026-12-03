import { describe, it, expect } from 'vitest';
import { inject, compile, flush, fixtures } from '@test/ng';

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
  const author = fixtures.user(inj);
  const fan = fixtures.user(inj);
  const post = fixtures.post(inj, 'text', {}, author.id);
  return { inj, author, fan, post, reblogs: inj.get('fgReblogs') };
}

describe('fgReblogs', () => {
  it('reblog, isReblogged and count', () => {
    const { inj, fan, post, reblogs } = setup();
    fixtures.signIn(inj, fan);
    expect(reblogs.isReblogged(post.id)).toBe(false);
    const r = reblogs.reblog(post.id);
    expect(r.userId).toBe(fan.id);
    expect(r.postId).toBe(post.id);
    expect(reblogs.isReblogged(post.id)).toBe(true);
    expect(reblogs.count(post.id)).toBe(1);
  });

  it('reblogging your own post is FORBIDDEN', () => {
    const { inj, author, post, reblogs } = setup();
    fixtures.signIn(inj, author);
    expect(codeOf(() => reblogs.reblog(post.id))).toBe('FORBIDDEN');
    expect(reblogs.count(post.id)).toBe(0);
  });

  it('reblog and unreblog are FORBIDDEN when signed out', () => {
    const { post, reblogs } = setup();
    expect(codeOf(() => reblogs.reblog(post.id))).toBe('FORBIDDEN');
    expect(codeOf(() => reblogs.unreblog(post.id))).toBe('FORBIDDEN');
  });

  it('reblogging a missing post is NOT_FOUND', () => {
    const { inj, fan, reblogs } = setup();
    fixtures.signIn(inj, fan);
    expect(codeOf(() => reblogs.reblog('nope'))).toBe('NOT_FOUND');
  });

  it('reblogging twice keeps one reblog', () => {
    const { inj, fan, post, reblogs } = setup();
    fixtures.signIn(inj, fan);
    reblogs.reblog(post.id);
    reblogs.reblog(post.id);
    expect(reblogs.count(post.id)).toBe(1);
  });

  it('unreblog removes it and counts across users', () => {
    const { inj, fan, post, reblogs } = setup();
    const other = fixtures.user(inj);
    fixtures.signIn(inj, other);
    reblogs.reblog(post.id);
    fixtures.signIn(inj, fan);
    reblogs.reblog(post.id);
    expect(reblogs.count(post.id)).toBe(2);
    expect(reblogs.unreblog(post.id)).toBe(true);
    expect(reblogs.isReblogged(post.id)).toBe(false);
    expect(reblogs.isReblogged(post.id, other.id)).toBe(true);
    expect(reblogs.count(post.id)).toBe(1);
    expect(reblogs.unreblog(post.id)).toBe(false);
  });

  it('registers feed source "reblogs" with the posts the user reblogged', () => {
    const { inj, author, fan, post } = setup();
    const reblogs = inj.get('fgReblogs');
    fixtures.post(inj, 'text', {}, author.id);
    fixtures.signIn(inj, fan);
    reblogs.reblog(post.id);
    const items = inj.get('fgFeed').forUser(fan.id);
    expect(items.map((i) => i.post.id)).toEqual([post.id]);
    expect(items[0].sources).toEqual(['reblogs']);
    expect(inj.get('fgFeed').forUser(author.id).some((i) => i.sources.includes('reblogs'))).toBe(false);
  });

  it('feed source is registered at boot without touching fgReblogs first', () => {
    const inj = inject();
    const author = fixtures.user(inj);
    const fan = fixtures.user(inj);
    const post = fixtures.post(inj, 'text', {}, author.id);
    inj.get('fgStore').insert('reblogs', { userId: fan.id, postId: post.id });
    expect(inj.get('fgFeed').forUser(fan.id).map((i) => i.post.id)).toEqual([post.id]);
  });

  it('cascade: deleting the post removes its reblogs and the feed entry', () => {
    const { inj, author, fan, post, reblogs } = setup();
    fixtures.signIn(inj, fan);
    reblogs.reblog(post.id);
    fixtures.signIn(inj, author);
    inj.get('fgPosts').remove(post.id);
    expect(inj.get('fgStore').list('reblogs')).toEqual([]);
    expect(reblogs.count(post.id)).toBe(0);
    expect(inj.get('fgFeed').forUser(fan.id)).toEqual([]);
  });

  it('survives a reload on the same storage', () => {
    const { inj, fan, post, reblogs } = setup();
    fixtures.signIn(inj, fan);
    reblogs.reblog(post.id);
    const again = inject({ storage: inj.get('fgStorageAdapter') });
    expect(again.get('fgReblogs').count(post.id)).toBe(1);
  });
});

describe('<fg-post-reblog>', () => {
  it('shows a reblog button and count to a non-owner and toggles', () => {
    const { inj, fan, post, reblogs } = setup();
    fixtures.signIn(inj, fan);
    const el = compile(inj, '<fg-post-reblog post="post"></fg-post-reblog>', { post });
    const btn = el[0].querySelector('.fg-reblog__toggle');
    expect(btn.textContent).toContain('Reblog');
    expect(el[0].querySelector('.fg-reblog__count').textContent).toBe('0');
    btn.click();
    flush(inj);
    expect(reblogs.isReblogged(post.id)).toBe(true);
    expect(el[0].querySelector('.fg-reblog__toggle').textContent).toContain('Reblogged');
    expect(el[0].querySelector('.fg-reblog__count').textContent).toBe('1');
    el[0].querySelector('.fg-reblog__toggle').click();
    flush(inj);
    expect(reblogs.isReblogged(post.id)).toBe(false);
    expect(el[0].querySelector('.fg-reblog__count').textContent).toBe('0');
  });

  it('hides the button for the post owner and for guests but still shows the count', () => {
    const { inj, author, post } = setup();
    const guest = compile(inj, '<fg-post-reblog post="post"></fg-post-reblog>', { post });
    expect(guest[0].querySelector('.fg-reblog__toggle')).toBeNull();
    fixtures.signIn(inj, author);
    const own = compile(inj, '<fg-post-reblog post="post"></fg-post-reblog>', { post });
    expect(own[0].querySelector('.fg-reblog__toggle')).toBeNull();
    expect(own[0].querySelector('.fg-reblog__count')).not.toBeNull();
  });

  it('renders in the post card slot', () => {
    const { inj, fan, post } = setup();
    fixtures.signIn(inj, fan);
    const el = compile(inj, '<fg-post-card item="item"></fg-post-card>', {
      item: { post, ownerName: 'A', sources: ['own'] },
    });
    expect(el[0].querySelector('fg-post-reblog .fg-reblog__toggle')).not.toBeNull();
  });
});
