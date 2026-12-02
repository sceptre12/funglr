import { describe, it, expect, vi } from 'vitest';
import { inject, fixtures } from '@test/ng';

function setup() {
  const inj = inject();
  inj.get('fgPostTypes').register('spec-note', {
    label: 'Spec note',
    icon: 'glyphicon glyphicon-pencil',
    formTemplateUrl: 'spec/form.html',
    formController: 'SpecFormCtrl',
    bodyTemplateUrl: 'spec/body.html',
    validate: (f) => (f.title ? [] : ['Title is required']),
  });
  return { inj, posts: inj.get('fgPosts') };
}

function codeOf(fn) {
  try {
    fn();
  } catch (e) {
    return e.code;
  }
  return 'no error';
}

describe('fgPosts', () => {
  it('create is FORBIDDEN when signed out', () => {
    const { posts } = setup();
    expect(codeOf(() => posts.create('spec-note', { title: 't' }))).toBe('FORBIDDEN');
  });

  it('create throws VALIDATION with details from the type validator', () => {
    const { inj, posts } = setup();
    fixtures.signIn(inj, fixtures.user(inj));
    let err;
    try {
      posts.create('spec-note', { title: '' });
    } catch (e) {
      err = e;
    }
    expect(err.code).toBe('VALIDATION');
    expect(err.details).toEqual(['Title is required']);
    expect(posts.listAll()).toEqual([]);
  });

  it('create rejects an unregistered type with VALIDATION', () => {
    const { inj, posts } = setup();
    fixtures.signIn(inj, fixtures.user(inj));
    expect(codeOf(() => posts.create('no-such-type', { title: 't' }))).toBe('VALIDATION');
  });

  it('create stores the post owned by the signed-in user', () => {
    const { inj, posts } = setup();
    const me = fixtures.signIn(inj, fixtures.user(inj));
    const media = fixtures.file('image/png', 10);
    const post = posts.create('spec-note', { title: 'Hi', subject: 's', body: 'b', media, extra: 'dropped' });
    expect(post).toEqual({
      id: post.id,
      ownerId: me.id,
      type: 'spec-note',
      title: 'Hi',
      subject: 's',
      body: 'b',
      media,
      createdAt: post.createdAt,
    });
    expect(posts.get(post.id)).toEqual(post);
    expect(posts.get('missing')).toBeNull();
    const plain = posts.create('spec-note', { title: 'No media' });
    expect(plain).not.toHaveProperty('media');
    expect(plain.body).toBe('');
  });

  it('lists by owner and all', () => {
    const { inj, posts } = setup();
    const a = fixtures.user(inj);
    const b = fixtures.user(inj);
    const pa = fixtures.post(inj, 'text', {}, a.id);
    const pb = fixtures.post(inj, 'text', {}, b.id);
    expect(posts.listByOwner(a.id)).toEqual([pa]);
    expect(posts.listAll().map((p) => p.id).sort()).toEqual([pa.id, pb.id].sort());
  });

  it('remove is FORBIDDEN unless the caller owns the post, NOT_FOUND when missing', () => {
    const { inj, posts } = setup();
    const owner = fixtures.user(inj);
    const other = fixtures.user(inj);
    const post = fixtures.post(inj, 'text', {}, owner.id);
    expect(codeOf(() => posts.remove(post.id))).toBe('FORBIDDEN');
    fixtures.signIn(inj, other);
    expect(codeOf(() => posts.remove(post.id))).toBe('FORBIDDEN');
    expect(posts.get(post.id)).not.toBeNull();
    expect(codeOf(() => posts.remove('missing'))).toBe('NOT_FOUND');
    fixtures.signIn(inj, owner);
    expect(posts.remove(post.id)).toBe(true);
    expect(posts.get(post.id)).toBeNull();
  });

  it('remove runs every onRemove hook with the post id; hooks can unregister', () => {
    const { inj, posts } = setup();
    const me = fixtures.signIn(inj, fixtures.user(inj));
    const first = vi.fn();
    const second = vi.fn();
    posts.onRemove(first);
    const off = posts.onRemove(second);
    const p1 = fixtures.post(inj, 'text', {}, me.id);
    const p2 = fixtures.post(inj, 'text', {}, me.id);
    posts.remove(p1.id);
    expect(first).toHaveBeenCalledWith(p1.id);
    expect(second).toHaveBeenCalledWith(p1.id);
    off();
    posts.remove(p2.id);
    expect(first).toHaveBeenCalledTimes(2);
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('a hook can cascade through the store', () => {
    const { inj, posts } = setup();
    const store = inj.get('fgStore');
    const me = fixtures.signIn(inj, fixtures.user(inj));
    const post = fixtures.post(inj, 'text', {}, me.id);
    store.insert('comments', { postId: post.id, body: 'x' });
    posts.onRemove((id) => store.removeWhere('comments', (c) => c.postId === id));
    posts.remove(post.id);
    expect(store.list('comments')).toEqual([]);
  });
});

describe('fgPostTypes', () => {
  it('registers, gets and lists types in registration order', () => {
    const inj = inject();
    const types = inj.get('fgPostTypes');
    const before = types.list().length;
    types.register('spec-a', { label: 'A', bodyTemplateUrl: 'a.html', validate: () => [] });
    types.register('spec-b', { label: 'B', bodyTemplateUrl: 'b.html', validate: () => [] });
    expect(types.get('spec-a')).toMatchObject({ type: 'spec-a', label: 'A', bodyTemplateUrl: 'a.html' });
    expect(types.get('nope')).toBeNull();
    expect(types.list().slice(before).map((t) => t.type)).toEqual(['spec-a', 'spec-b']);
  });

  it('rejects a duplicate type with CONFLICT and a bad type with VALIDATION', () => {
    const types = inject().get('fgPostTypes');
    types.register('spec-a', { label: 'A' });
    expect(codeOf(() => types.register('spec-a', { label: 'again' }))).toBe('CONFLICT');
    expect(codeOf(() => types.register('', { label: 'x' }))).toBe('VALIDATION');
  });
});
