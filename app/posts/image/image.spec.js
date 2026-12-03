import { describe, it, expect, vi } from 'vitest';
import { inject, compile, fixtures } from '@test/ng';

function setup() {
  const inj = inject();
  const me = fixtures.signIn(inj, fixtures.user(inj));
  return { inj, me, posts: inj.get('fgPosts') };
}

function errorsOf(posts, fields) {
  try {
    posts.create('image', fields);
  } catch (e) {
    expect(e.code).toBe('VALIDATION');
    return e.details;
  }
  return [];
}

describe('image post type', () => {
  it('is registered with its templates and form controller', () => {
    const def = inject().get('fgPostTypes').get('image');
    expect(def.label).toBe('Image');
    expect(def.formController).toBe('FgImagePostFormCtrl');
    expect(def.bodyTemplateUrl).toBe('app/posts/image/image-body.html');
  });

  it('accepts a titled image of at most 512 KB, including exactly 512 KB', () => {
    const { posts } = setup();
    const media = fixtures.file('image/png', 512 * 1024);
    const post = posts.create('image', { title: 'Cat', media });
    expect(post.type).toBe('image');
    expect(post.media).toEqual(media);
  });

  it('rejects an oversize image', () => {
    const { posts } = setup();
    const errors = errorsOf(posts, { title: 'Big', media: fixtures.file('image/png', 512 * 1024 + 1) });
    expect(errors).toEqual(['The image must be at most 512 KB']);
    expect(posts.listAll()).toEqual([]);
  });

  it('rejects the wrong mime type', () => {
    const { posts } = setup();
    expect(errorsOf(posts, { title: 'Song', media: fixtures.file('audio/mpeg', 10) })).toEqual(['The file must be an image']);
    expect(errorsOf(posts, { title: 'Doc', media: fixtures.file('text/plain', 10) })).toEqual(['The file must be an image']);
  });

  it('requires media', () => {
    const { posts } = setup();
    expect(errorsOf(posts, { title: 'No file' })).toEqual(['An image is required']);
    expect(errorsOf(posts, { title: 'No file', media: null })).toEqual(['An image is required']);
  });

  it('requires a title', () => {
    const { posts } = setup();
    const media = fixtures.file('image/png', 10);
    expect(errorsOf(posts, { media })).toEqual(['Title is required']);
    expect(errorsOf(posts, { title: '   ', media })).toEqual(['Title is required']);
  });

  it('reports every problem at once', () => {
    const { posts } = setup();
    expect(errorsOf(posts, { title: '', media: fixtures.file('text/plain', 600 * 1024) })).toEqual([
      'Title is required',
      'The file must be an image',
      'The image must be at most 512 KB',
    ]);
  });
});

describe('image post body', () => {
  it('renders an <img> whose alt is the title and whose src is the data URL', () => {
    const inj = inject();
    const post = fixtures.post(inj, 'image', { title: 'Sunset', body: 'Golden hour' });
    const el = compile(inj, '<section><div ng-include="url"></div></section>', {
      url: inj.get('fgPostTypes').get('image').bodyTemplateUrl,
      post,
    });
    const img = el[0].querySelector('img');
    expect(img).not.toBeNull();
    expect(img.getAttribute('alt')).toBe('Sunset');
    expect(img.getAttribute('src')).toBe(post.media.dataUrl);
    expect(el[0].textContent).toContain('Golden hour');
  });

  it('renders inside <fg-post-card>', () => {
    const inj = inject();
    const post = fixtures.post(inj, 'image', { title: 'Pic' });
    const el = compile(inj, '<fg-post-card item="item"></fg-post-card>', {
      item: { post, ownerName: 'Ann Lee', sources: ['own'] },
    });
    expect(el[0].querySelector('.fg-card__body img').getAttribute('alt')).toBe('Pic');
  });
});

describe('image form controller', () => {
  function controller(inj, modal) {
    return inj.get('$controller')('FgImagePostFormCtrl', {
      $uibModalInstance: modal,
      postType: 'image',
    });
  }

  it('creates the post and closes with it', () => {
    const { inj, posts } = setup();
    const modal = { close: vi.fn(), dismiss: vi.fn() };
    const form = controller(inj, modal);
    form.fields.title = 'Hi';
    form.fields.media = fixtures.file('image/png', 5);
    form.submit();
    expect(modal.close).toHaveBeenCalledWith(posts.listAll()[0]);
    expect(form.errors).toEqual([]);
  });

  it('shows validation errors and stays open', () => {
    const { inj } = setup();
    const modal = { close: vi.fn(), dismiss: vi.fn() };
    const form = controller(inj, modal);
    form.submit();
    expect(modal.close).not.toHaveBeenCalled();
    expect(form.errors).toEqual(['Title is required', 'An image is required']);
  });

  it('cancel dismisses the modal', () => {
    const { inj } = setup();
    const modal = { close: vi.fn(), dismiss: vi.fn() };
    controller(inj, modal).cancel();
    expect(modal.dismiss).toHaveBeenCalledWith('cancel');
  });

  it('the form template uses image/* and the file directive', () => {
    const { inj } = setup();
    const el = compile(inj, '<section><div ng-include="url"></div></section>', {
      url: inj.get('fgPostTypes').get('image').formTemplateUrl,
      form: { fields: {}, errors: [] },
    });
    const input = el[0].querySelector('input[type=file]');
    expect(input.getAttribute('accept')).toBe('image/*');
    expect(input.hasAttribute('fg-file-data-url')).toBe(true);
  });
});
