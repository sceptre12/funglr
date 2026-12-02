import { describe, it, expect, vi } from 'vitest';
import { inject } from '@test/ng';

describe('fgStore', () => {
  it('declares the six collections', () => {
    const inj = inject();
    expect(inj.get('FG_COLLECTIONS')).toEqual(['users', 'posts', 'comments', 'likes', 'reblogs', 'follows']);
  });

  it('insert adds a string id and an epoch-ms createdAt', () => {
    const store = inject().get('fgStore');
    const before = Date.now();
    const rec = store.insert('posts', { title: 'a' });
    expect(typeof rec.id).toBe('string');
    expect(rec.id.length).toBeGreaterThan(0);
    expect(rec.createdAt).toBeGreaterThanOrEqual(before);
    expect(rec.title).toBe('a');
    expect(store.insert('posts', { title: 'b' }).id).not.toBe(rec.id);
  });

  it('get returns a copy or null', () => {
    const store = inject().get('fgStore');
    const rec = store.insert('users', { firstname: 'Ann' });
    const got = store.get('users', rec.id);
    expect(got).toEqual(rec);
    got.firstname = 'changed';
    expect(store.get('users', rec.id).firstname).toBe('Ann');
    expect(store.get('users', 'missing')).toBeNull();
  });

  it('list returns copies, optionally filtered', () => {
    const store = inject().get('fgStore');
    store.insert('likes', { postId: 'p1' });
    store.insert('likes', { postId: 'p2' });
    expect(store.list('likes')).toHaveLength(2);
    const only = store.list('likes', (r) => r.postId === 'p2');
    expect(only).toHaveLength(1);
    only[0].postId = 'x';
    expect(store.list('likes', (r) => r.postId === 'x')).toHaveLength(0);
  });

  it('update merges a patch, keeps id and createdAt, throws NOT_FOUND', () => {
    const store = inject().get('fgStore');
    const rec = store.insert('posts', { title: 'a', body: 'b' });
    const upd = store.update('posts', rec.id, { title: 'c', id: 'evil', createdAt: 1 });
    expect(upd).toEqual({ ...rec, title: 'c' });
    expect(store.get('posts', rec.id).title).toBe('c');
    expect(() => store.update('posts', 'missing', {})).toThrow(expect.objectContaining({ code: 'NOT_FOUND' }));
  });

  it('remove and removeWhere', () => {
    const store = inject().get('fgStore');
    const a = store.insert('comments', { postId: 'p1' });
    store.insert('comments', { postId: 'p1' });
    store.insert('comments', { postId: 'p2' });
    expect(store.remove('comments', a.id)).toBe(true);
    expect(store.remove('comments', a.id)).toBe(false);
    expect(store.removeWhere('comments', (r) => r.postId === 'p1')).toBe(1);
    expect(store.list('comments')).toHaveLength(1);
  });

  it('rejects an unknown collection', () => {
    const store = inject().get('fgStore');
    expect(() => store.insert('nope', {})).toThrow(expect.objectContaining({ code: 'VALIDATION' }));
  });

  it('notifies subscribers with the collection name until unsubscribed', () => {
    const store = inject().get('fgStore');
    const fn = vi.fn();
    const off = store.subscribe(fn);
    const rec = store.insert('follows', { a: 1 });
    store.update('follows', rec.id, { a: 2 });
    store.remove('follows', rec.id);
    expect(fn.mock.calls).toEqual([['follows'], ['follows'], ['follows']]);
    off();
    store.insert('follows', {});
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('reset empties every collection', () => {
    const store = inject().get('fgStore');
    store.insert('users', {});
    store.insert('posts', {});
    store.reset();
    expect(store.list('users')).toEqual([]);
    expect(store.list('posts')).toEqual([]);
  });

  it('persists under funglr:v1:<collection> and survives a reload', () => {
    const inj = inject();
    const storage = inj.get('fgStorageAdapter');
    const rec = inj.get('fgStore').insert('posts', { title: 'kept' });
    expect(JSON.parse(storage.getItem('funglr:v1:posts'))).toEqual([rec]);
    const reloaded = inject({ storage });
    expect(reloaded.get('fgStore').get('posts', rec.id)).toEqual(rec);
  });

  it('treats unreadable stored data as empty', () => {
    const storage = { getItem: () => '{not json', setItem() {}, removeItem() {} };
    expect(inject({ storage }).get('fgStore').list('posts')).toEqual([]);
  });

  it('throws QUOTA when the storage is full', () => {
    const storage = {
      getItem: () => null,
      setItem() {
        throw new DOMException('full', 'QuotaExceededError');
      },
      removeItem() {},
    };
    const store = inject({ storage }).get('fgStore');
    let err;
    try {
      store.insert('posts', { title: 'big' });
    } catch (e) {
      err = e;
    }
    expect(err).toBeInstanceOf(inject().get('FgError'));
    expect(err.code).toBe('QUOTA');
  });
});
