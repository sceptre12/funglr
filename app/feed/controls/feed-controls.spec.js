import { describe, it, expect } from 'vitest';
import { inject, flush, compile, fixtures } from '@test/ng';

function item(id, type, createdAt, sources) {
  return { post: { id, type, createdAt }, ownerName: 'n', sources: sources || ['own'] };
}

const ITEMS = [
  item('a', 'text', 50, ['own']),
  item('b', 'image', 40, ['following']),
  item('c', 'audio', 30, ['reblogs']),
  item('d', 'text', 20, ['following', 'reblogs']),
  item('e', 'image', 10, ['own', 'reblogs']),
];

function ids(list) {
  return list.map((i) => i.post.id);
}

function query() {
  return inject().get('fgFeedQuery');
}

describe('fgFeedQuery.apply', () => {
  it('returns every item newest first with no query', () => {
    const q = query();
    expect(ids(q.apply(ITEMS))).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(ids(q.apply(ITEMS, {}))).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('sorts newest first, even when given unordered input', () => {
    const shuffled = [ITEMS[2], ITEMS[0], ITEMS[4], ITEMS[1], ITEMS[3]];
    expect(ids(query().apply(shuffled, { sort: 'newest' }))).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('sorts oldest first', () => {
    expect(ids(query().apply(ITEMS, { sort: 'oldest' }))).toEqual(['e', 'd', 'c', 'b', 'a']);
  });

  it('filters by a single type', () => {
    expect(ids(query().apply(ITEMS, { sort: 'newest', types: ['image'] }))).toEqual(['b', 'e']);
  });

  it('filters by several types', () => {
    expect(ids(query().apply(ITEMS, { sort: 'newest', types: ['text', 'audio'] }))).toEqual(['a', 'c', 'd']);
  });

  it('treats absent or empty types as no filter', () => {
    const q = query();
    expect(ids(q.apply(ITEMS, { sort: 'newest', types: [] }))).toHaveLength(5);
    expect(ids(q.apply(ITEMS, { sort: 'newest' }))).toHaveLength(5);
  });

  it('source all keeps everything', () => {
    expect(ids(query().apply(ITEMS, { sort: 'newest', source: 'all' }))).toHaveLength(5);
  });

  it('source own keeps items tagged own', () => {
    expect(ids(query().apply(ITEMS, { sort: 'newest', source: 'own' }))).toEqual(['a', 'e']);
  });

  it('source following keeps items tagged following (W11 tag)', () => {
    expect(ids(query().apply(ITEMS, { sort: 'newest', source: 'following' }))).toEqual(['b', 'd']);
  });

  it('source reblogs keeps items tagged reblogs', () => {
    expect(ids(query().apply(ITEMS, { sort: 'newest', source: 'reblogs' }))).toEqual(['c', 'd', 'e']);
  });

  it('combines sort, types and source', () => {
    const out = query().apply(ITEMS, { sort: 'oldest', types: ['image', 'text'], source: 'following' });
    expect(ids(out)).toEqual(['d', 'b']);
    expect(ids(query().apply(ITEMS, { sort: 'newest', types: ['audio'], source: 'own' }))).toEqual([]);
  });

  it('does not mutate the input array or its items', () => {
    const input = [ITEMS[4], ITEMS[0], ITEMS[2]];
    const copy = input.slice();
    const out = query().apply(input, { sort: 'oldest', types: ['text', 'image', 'audio'] });
    expect(input).toEqual(copy);
    expect(input.map((i) => i.post.id)).toEqual(['e', 'a', 'c']);
    expect(out).not.toBe(input);
  });

  it('works end to end through fgFeed.forUser with the following tag', () => {
    const inj = inject();
    const me = fixtures.signIn(inj, fixtures.user(inj));
    const other = fixtures.user(inj);
    const mine = fixtures.post(inj, 'text', { createdAt: 1 }, me.id);
    const theirs = fixtures.post(inj, 'text', { createdAt: 2 }, other.id);
    inj.get('fgFollow').follow(other.id);
    const feed = inj.get('fgFeed');
    const out = feed.forUser(me.id, { sort: 'newest', source: 'following' });
    expect(ids(out)).toEqual([theirs.id]);
    expect(out[0].sources).toEqual(['following']);
    expect(ids(feed.forUser(me.id, { sort: 'oldest', source: 'all' }))).toEqual([mine.id, theirs.id]);
    expect(ids(feed.forUser(me.id, { sort: 'newest', source: 'own' }))).toEqual([mine.id]);
  });
});

describe('<fg-feed-controls>', () => {
  function setup(extra) {
    const inj = inject();
    const types = inj.get('fgPostTypes');
    ['text', 'image', 'audio'].forEach((t) => {
      if (!types.get(t)) types.register(t, { label: t.toUpperCase() });
    });
    const calls = [];
    const q = Object.assign({ sort: 'newest', source: 'all' }, extra);
    const el = compile(inj, '<fg-feed-controls query="q" on-change="changed()"></fg-feed-controls>', {
      q,
      changed: () => calls.push(angular.copy(q)),
    });
    return { inj, el, q, calls };
  }

  function change(inj, node, value) {
    if (value !== undefined) node.value = value;
    node.dispatchEvent(new window.Event(node.tagName === 'SELECT' ? 'change' : 'click', { bubbles: true }));
    flush(inj);
  }

  it('renders sort, source and a checkbox per registered post type', () => {
    const { inj, el } = setup();
    const typeCount = inj.get('fgPostTypes').list().length;
    expect(el[0].querySelector('select.fg-sort')).not.toBeNull();
    expect(el[0].querySelector('select.fg-source')).not.toBeNull();
    expect(el[0].querySelectorAll('input.fg-type')).toHaveLength(typeCount);
    expect([...el[0].querySelector('select.fg-sort').options].map((o) => o.value)).toEqual(['newest', 'oldest']);
    expect([...el[0].querySelector('select.fg-source').options].map((o) => o.value)).toEqual([
      'all',
      'own',
      'following',
      'reblogs',
    ]);
  });

  it('shows the current query in the controls', () => {
    const { el } = setup({ sort: 'oldest', source: 'following' });
    expect(el[0].querySelector('select.fg-sort').value).toBe('oldest');
    expect(el[0].querySelector('select.fg-source').value).toBe('following');
  });

  it('calls on-change with the updated sort', () => {
    const { inj, el, q, calls } = setup();
    change(inj, el[0].querySelector('select.fg-sort'), 'oldest');
    expect(q.sort).toBe('oldest');
    expect(calls).toHaveLength(1);
    expect(calls[0].sort).toBe('oldest');
  });

  it('calls on-change with the updated source', () => {
    const { inj, el, q, calls } = setup();
    change(inj, el[0].querySelector('select.fg-source'), 'following');
    expect(q.source).toBe('following');
    expect(calls.at(-1).source).toBe('following');
  });

  it('calls on-change with the checked types, and drops them when unchecked', () => {
    const { inj, el, q, calls } = setup();
    const boxes = el[0].querySelectorAll('input.fg-type');
    const first = boxes[0];
    change(inj, first);
    expect(q.types).toEqual([first.value]);
    expect(calls.at(-1).types).toEqual([first.value]);
    change(inj, first);
    expect(q.types || []).toEqual([]);
    expect(calls).toHaveLength(2);
  });
});
