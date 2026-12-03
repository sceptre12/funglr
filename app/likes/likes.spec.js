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
  const me = fixtures.signIn(inj, fixtures.user(inj));
  const author = fixtures.user(inj);
  const post = fixtures.post(inj, 'text', {}, author.id);
  return { inj, me, author, post, likes: inj.get('fgLikes') };
}

describe('fgLikes', () => {
  it('like, isLiked, count and unlike', () => {
    const { likes, post, me } = setup();
    expect(likes.isLiked(post.id)).toBe(false);
    expect(likes.count(post.id)).toBe(0);
    const like = likes.like(post.id);
    expect(like).toMatchObject({ postId: post.id, userId: me.id });
    expect(likes.isLiked(post.id)).toBe(true);
    expect(likes.count(post.id)).toBe(1);
    expect(likes.unlike(post.id)).toBe(true);
    expect(likes.isLiked(post.id)).toBe(false);
    expect(likes.count(post.id)).toBe(0);
    expect(likes.unlike(post.id)).toBe(false);
  });

  it('is FORBIDDEN when signed out and NOT_FOUND for a missing post', () => {
    const inj = inject();
    const likes = inj.get('fgLikes');
    const post = fixtures.post(inj, 'text');
    expect(codeOf(() => likes.like(post.id))).toBe('FORBIDDEN');
    expect(codeOf(() => likes.unlike(post.id))).toBe('FORBIDDEN');
    expect(likes.isLiked(post.id)).toBe(false);
    fixtures.signIn(inj, fixtures.user(inj));
    expect(codeOf(() => likes.like('missing'))).toBe('NOT_FOUND');
  });

  it('allows at most one like per user per post (double like is idempotent)', () => {
    const { inj, likes, post } = setup();
    const first = likes.like(post.id);
    const second = likes.like(post.id);
    expect(second.id).toBe(first.id);
    expect(likes.count(post.id)).toBe(1);
    expect(inj.get('fgStore').list('likes')).toHaveLength(1);
    fixtures.signIn(inj, fixtures.user(inj));
    likes.like(post.id);
    expect(likes.count(post.id)).toBe(2);
  });

  it('receivedBy lists likes on a user\'s posts, newest first', () => {
    const { inj, likes, author, post } = setup();
    const other = fixtures.post(inj, 'text', {}, author.id);
    const unrelated = fixtures.post(inj, 'text');
    const a = likes.like(post.id);
    const b = likes.like(other.id);
    likes.like(unrelated.id);
    const received = likes.receivedBy(author.id);
    expect(received.map((l) => l.id)).toEqual([b.id, a.id]);
    expect(likes.receivedBy('nobody')).toEqual([]);
  });

  it('cascades: removing a post removes its likes only', () => {
    const { inj, likes } = setup();
    const owner = fixtures.signIn(inj, fixtures.user(inj));
    const mine = fixtures.post(inj, 'text', {}, owner.id);
    const keep = fixtures.post(inj, 'text');
    likes.like(mine.id);
    likes.like(keep.id);
    inj.get('fgPosts').remove(mine.id);
    expect(likes.count(mine.id)).toBe(0);
    expect(likes.count(keep.id)).toBe(1);
    expect(inj.get('fgStore').list('likes')).toHaveLength(1);
  });
});

describe('<fg-post-like>', () => {
  const HTML = '<fg-post-like post="post"></fg-post-like>';

  it('toggles like/unlike and shows the count', () => {
    const { inj, post, likes } = setup();
    const el = compile(inj, HTML, { post });
    const btn = () => el[0].querySelector('button');
    const count = () => el[0].querySelector('.fg-like__count').textContent.trim();
    expect(count()).toBe('0');
    expect(btn().textContent).toContain('Like');
    btn().click();
    flush(inj);
    expect(likes.isLiked(post.id)).toBe(true);
    expect(count()).toBe('1');
    expect(btn().textContent).toContain('Unlike');
    btn().click();
    flush(inj);
    expect(likes.isLiked(post.id)).toBe(false);
    expect(count()).toBe('0');
  });

  it('shows other users\' likes in the count and disables the button when signed out', () => {
    const inj = inject();
    const post = fixtures.post(inj, 'text');
    const fan = fixtures.user(inj);
    fixtures.signIn(inj, fan);
    inj.get('fgLikes').like(post.id);
    inj.get('fgSession').end();
    flush(inj);
    const el = compile(inj, HTML, { post });
    expect(el[0].querySelector('.fg-like__count').textContent.trim()).toBe('1');
    expect(el[0].querySelector('button').disabled).toBe(true);
  });

  it('renders inside the post card slot', () => {
    const { inj, post } = setup();
    const item = { post, ownerName: 'A', sources: ['own'] };
    const el = compile(inj, '<fg-post-card item="item"></fg-post-card>', { item });
    expect(el[0].querySelector('fg-post-like .fg-like__toggle')).not.toBeNull();
  });
});
