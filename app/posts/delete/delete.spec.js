import { describe, it, expect, vi } from 'vitest';
import { inject, compile, flush, fixtures } from '@test/ng';

const TAG = '<fg-post-delete post="post"></fg-post-delete>';

function setup() {
  const inj = inject();
  const owner = fixtures.user(inj);
  const other = fixtures.user(inj);
  const post = fixtures.post(inj, 'text', {}, owner.id);
  return { inj, owner, other, post };
}

describe('<fg-post-delete>', () => {
  it('registers the directive on funglr.posts.text', () => {
    expect(inject().has('fgPostDeleteDirective')).toBe(true);
  });

  it('renders a delete button for the owner', () => {
    const { inj, owner, post } = setup();
    fixtures.signIn(inj, owner);
    const el = compile(inj, TAG, { post });
    expect(el[0].querySelector('button')).not.toBeNull();
  });

  it('renders nothing for a non-owner', () => {
    const { inj, other, post } = setup();
    fixtures.signIn(inj, other);
    const el = compile(inj, TAG, { post });
    expect(el[0].querySelector('button')).toBeNull();
  });

  it('renders nothing when signed out', () => {
    const { inj, post } = setup();
    const el = compile(inj, TAG, { post });
    expect(el[0].querySelector('button')).toBeNull();
  });

  it('appears when the owner signs in and disappears on sign out', () => {
    const { inj, owner, post } = setup();
    const el = compile(inj, TAG, { post });
    expect(el[0].querySelector('button')).toBeNull();
    fixtures.signIn(inj, owner);
    flush(inj);
    expect(el[0].querySelector('button')).not.toBeNull();
    inj.get('fgSession').end();
    flush(inj);
    expect(el[0].querySelector('button')).toBeNull();
  });

  it('clicking calls fgPosts.remove with the post id and the post is removed', () => {
    const { inj, owner, post } = setup();
    fixtures.signIn(inj, owner);
    const posts = inj.get('fgPosts');
    const spy = vi.spyOn(posts, 'remove');
    const el = compile(inj, TAG, { post });
    angular.element(el[0].querySelector('button')).triggerHandler('click');
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith(post.id);
    expect(posts.get(post.id)).toBeNull();
  });

  it('is rendered in the card header slot for the owner only', () => {
    const { inj, owner, other, post } = setup();
    const item = { post, ownerName: 'X', sources: ['own'] };
    fixtures.signIn(inj, other);
    const card = '<fg-post-card item="item"></fg-post-card>';
    expect(compile(inj, card, { item })[0].querySelector('fg-post-delete button')).toBeNull();
    fixtures.signIn(inj, owner);
    expect(compile(inj, card, { item })[0].querySelector('fg-post-delete button')).not.toBeNull();
  });
});
