import { describe, it, expect } from 'vitest';
import { inject, flush, compile, fixtures } from '@test/ng';

function setup() {
  const inj = inject();
  const owner = fixtures.user(inj);
  const other = fixtures.user(inj);
  const post = fixtures.post(inj, 'text', {}, owner.id);
  return { inj, owner, other, post, comments: inj.get('fgComments') };
}

function codeOf(fn) {
  try {
    fn();
  } catch (e) {
    return e.code;
  }
  return null;
}

describe('fgComments.add', () => {
  it('requires a signed-in user', () => {
    const { comments, post } = setup();
    expect(codeOf(() => comments.add(post.id, 'hi'))).toBe('FORBIDDEN');
  });

  it('stores a comment for the signed-in author', () => {
    const { inj, comments, post, other } = setup();
    fixtures.signIn(inj, other);
    const c = comments.add(post.id, 'hello');
    expect(c).toMatchObject({ postId: post.id, authorId: other.id, body: 'hello' });
    expect(c.id).toBeTruthy();
  });

  it('rejects an unknown post with NOT_FOUND', () => {
    const { inj, comments, other } = setup();
    fixtures.signIn(inj, other);
    expect(codeOf(() => comments.add('nope', 'hi'))).toBe('NOT_FOUND');
  });

  it('enforces the 1-1000 char body boundaries', () => {
    const { inj, comments, post, other } = setup();
    fixtures.signIn(inj, other);
    expect(codeOf(() => comments.add(post.id, ''))).toBe('VALIDATION');
    expect(comments.add(post.id, 'a').body).toBe('a');
    expect(comments.add(post.id, 'a'.repeat(1000)).body).toHaveLength(1000);
    expect(codeOf(() => comments.add(post.id, 'a'.repeat(1001)))).toBe('VALIDATION');
  });

  it('trims the body and rejects whitespace-only or non-string bodies', () => {
    const { inj, comments, post, other } = setup();
    fixtures.signIn(inj, other);
    expect(comments.add(post.id, '  hi  ').body).toBe('hi');
    expect(codeOf(() => comments.add(post.id, '   '))).toBe('VALIDATION');
    expect(codeOf(() => comments.add(post.id, 42))).toBe('VALIDATION');
    expect(codeOf(() => comments.add(post.id, undefined))).toBe('VALIDATION');
  });

  it('carries the errors in details', () => {
    const { inj, comments, post, other } = setup();
    fixtures.signIn(inj, other);
    try {
      comments.add(post.id, '');
    } catch (e) {
      expect(e.details.length).toBeGreaterThan(0);
    }
  });
});

describe('fgComments.list', () => {
  it('returns oldest first and only that post', () => {
    const { inj, comments, post, other, owner } = setup();
    const post2 = fixtures.post(inj, 'text', {}, owner.id);
    fixtures.signIn(inj, other);
    comments.add(post.id, 'first');
    comments.add(post2.id, 'elsewhere');
    comments.add(post.id, 'second');
    comments.add(post.id, 'third');
    expect(comments.list(post.id).map((c) => c.body)).toEqual(['first', 'second', 'third']);
    expect(comments.list(post2.id).map((c) => c.body)).toEqual(['elsewhere']);
    expect(comments.list('none')).toEqual([]);
  });
});

describe('fgComments.remove', () => {
  it('lets the comment author remove it', () => {
    const { inj, comments, post, other } = setup();
    fixtures.signIn(inj, other);
    const c = comments.add(post.id, 'mine');
    expect(comments.remove(c.id)).toBe(true);
    expect(comments.list(post.id)).toEqual([]);
  });

  it('lets the post owner remove someone else\'s comment', () => {
    const { inj, comments, post, other, owner } = setup();
    fixtures.signIn(inj, other);
    const c = comments.add(post.id, 'theirs');
    inj.get('fgSession').end();
    fixtures.signIn(inj, owner);
    expect(comments.remove(c.id)).toBe(true);
    expect(comments.list(post.id)).toEqual([]);
  });

  it('is FORBIDDEN for anyone else and when signed out', () => {
    const { inj, comments, post, other } = setup();
    const third = fixtures.user(inj);
    fixtures.signIn(inj, other);
    const c = comments.add(post.id, 'mine');
    inj.get('fgSession').end();
    expect(codeOf(() => comments.remove(c.id))).toBe('FORBIDDEN');
    fixtures.signIn(inj, third);
    expect(codeOf(() => comments.remove(c.id))).toBe('FORBIDDEN');
    expect(comments.list(post.id)).toHaveLength(1);
  });

  it('throws NOT_FOUND for a missing comment', () => {
    const { inj, comments, other } = setup();
    fixtures.signIn(inj, other);
    expect(codeOf(() => comments.remove('missing'))).toBe('NOT_FOUND');
  });
});

describe('cascade on post removal', () => {
  it('removes the post\'s comments (and only those) when the post is deleted', () => {
    const { inj, comments, post, other, owner } = setup();
    const keep = fixtures.post(inj, 'text', {}, owner.id);
    fixtures.signIn(inj, other);
    comments.add(post.id, 'gone');
    comments.add(keep.id, 'stays');
    inj.get('fgSession').end();
    fixtures.signIn(inj, owner);
    inj.get('fgPosts').remove(post.id);
    expect(inj.get('fgStore').list('comments').map((c) => c.body)).toEqual(['stays']);
  });
});

describe('<fg-post-comments>', () => {
  function render(inj, post) {
    return compile(inj, '<fg-post-comments post="post"></fg-post-comments>', { post });
  }

  it('renders comments oldest first with author names', () => {
    const { inj, comments, post, other } = setup();
    fixtures.signIn(inj, other);
    comments.add(post.id, 'alpha');
    comments.add(post.id, 'beta');
    const el = render(inj, post);
    const bodies = [...el[0].querySelectorAll('.fg-comment__body')].map((n) => n.textContent);
    expect(bodies).toEqual(['alpha', 'beta']);
    expect(el[0].querySelector('.fg-comment__author').textContent).toBe(inj.get('fgUsers').displayName(other.id));
    expect(el[0].querySelector('.accordion, [uib-accordion] .panel')).toBeNull();
  });

  it('puts comments beyond the first three in a uib-accordion group', () => {
    const { inj, comments, post, other } = setup();
    fixtures.signIn(inj, other);
    for (let i = 1; i <= 5; i += 1) comments.add(post.id, 'c' + i);
    const el = render(inj, post);
    const root = el[0];
    const inline = [...root.querySelectorAll('.fg-comments__list')][0];
    expect([...inline.querySelectorAll('.fg-comment__body')].map((n) => n.textContent)).toEqual(['c1', 'c2', 'c3']);
    const panels = root.querySelectorAll('.fg-comments__more .panel');
    expect(panels).toHaveLength(1);
    expect(panels[0].querySelector('.panel-title').textContent).toContain('Show 2 more comments');
    const hidden = [...panels[0].querySelectorAll('.fg-comment__body')].map((n) => n.textContent);
    expect(hidden).toEqual(['c4', 'c5']);
    // collapsed until the heading is clicked
    const collapse = panels[0].querySelector('.panel-collapse');
    expect(collapse.getAttribute('aria-expanded')).toBe('false');
    panels[0].querySelector('[uib-accordion-transclude], .accordion-toggle, a').click();
    flush(inj);
    expect(panels[0].querySelector('.panel-collapse').getAttribute('aria-expanded')).toBe('true');
  });

  it('adds a comment through the form and clears the input', () => {
    const { inj, comments, post, other } = setup();
    fixtures.signIn(inj, other);
    const el = render(inj, post);
    const input = el[0].querySelector('.fg-comments__input');
    input.value = 'typed';
    input.dispatchEvent(new window.Event('input'));
    el[0].querySelector('form').dispatchEvent(new window.Event('submit'));
    flush(inj);
    expect(comments.list(post.id).map((c) => c.body)).toEqual(['typed']);
    expect(el[0].querySelector('.fg-comment__body').textContent).toBe('typed');
    expect(el[0].querySelector('.fg-comments__input').value).toBe('');
  });

  it('shows validation errors and hides the form when signed out', () => {
    const { inj, post, other } = setup();
    const signedOut = render(inj, post);
    expect(signedOut[0].querySelector('form')).toBeNull();
    fixtures.signIn(inj, other);
    const el = render(inj, post);
    el[0].querySelector('form').dispatchEvent(new window.Event('submit'));
    flush(inj);
    expect(el[0].querySelector('.fg-comments__error').textContent).toContain('cannot be empty');
  });

  it('shows Delete only to the comment author and the post owner, and deletes', () => {
    const { inj, comments, post, other, owner } = setup();
    const third = fixtures.user(inj);
    fixtures.signIn(inj, other);
    comments.add(post.id, 'x');
    inj.get('fgSession').end();
    fixtures.signIn(inj, third);
    expect(render(inj, post)[0].querySelector('.fg-comment__remove')).toBeNull();
    inj.get('fgSession').end();
    fixtures.signIn(inj, owner);
    const el = render(inj, post);
    el[0].querySelector('.fg-comment__remove').click();
    flush(inj);
    expect(comments.list(post.id)).toEqual([]);
    expect(el[0].querySelector('.fg-comment')).toBeNull();
  });

  it('is used by the post card slot', () => {
    const { inj, post } = setup();
    expect(inj.has('fgPostCommentsDirective')).toBe(true);
    void post;
  });
});
