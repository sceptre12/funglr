import { describe, it, expect, vi } from 'vitest';
import { inject, compile, flush, fixtures } from '@test/ng';

const FORM_URL = 'app/posts/text/text-form.html';

function fieldErrors(inj, fields) {
  return inj.get('fgPostTypes').get('text').validate(fields);
}

function setValue(el, selector, value) {
  const input = angular.element(el[0].querySelector(selector));
  input.val(value);
  input.triggerHandler('input');
}

function openForm(inj) {
  const modal = { close: vi.fn(), dismiss: vi.fn() };
  const form = inj.get('$controller')('TextPostFormCtrl', { $uibModalInstance: modal, postType: 'text' });
  const el = compile(inj, `<div><div ng-include="'${FORM_URL}'"></div></div>`, { form });
  return { form, modal, el };
}

describe('text post type registration', () => {
  it('registers `text` with label, form, controller and body template', () => {
    const def = inject().get('fgPostTypes').get('text');
    expect(def).toBeTruthy();
    expect(def.label).toBeTruthy();
    expect(def.formTemplateUrl).toBe(FORM_URL);
    expect(def.formController).toBe('TextPostFormCtrl');
    expect(def.bodyTemplateUrl).toBe('app/posts/text/text-body.html');
    expect(typeof def.validate).toBe('function');
  });

  it('appears in the registry list', () => {
    expect(inject().get('fgPostTypes').list().map((t) => t.type)).toContain('text');
  });
});

describe('text validation rules', () => {
  const ok = { title: 'Hello', body: 'World' };

  it('accepts a valid post', () => {
    expect(fieldErrors(inject(), ok)).toEqual([]);
  });

  it('title is required', () => {
    const inj = inject();
    expect(fieldErrors(inj, { ...ok, title: '' }).length).toBeGreaterThan(0);
    expect(fieldErrors(inj, { ...ok, title: undefined }).length).toBeGreaterThan(0);
    expect(fieldErrors(inj, { ...ok, title: '   ' }).length).toBeGreaterThan(0);
  });

  it('title of 120 chars is valid, 121 is invalid', () => {
    const inj = inject();
    expect(fieldErrors(inj, { ...ok, title: 'a'.repeat(120) })).toEqual([]);
    expect(fieldErrors(inj, { ...ok, title: 'a'.repeat(121) }).length).toBeGreaterThan(0);
  });

  it('body is required', () => {
    const inj = inject();
    expect(fieldErrors(inj, { ...ok, body: '' }).length).toBeGreaterThan(0);
    expect(fieldErrors(inj, { ...ok, body: undefined }).length).toBeGreaterThan(0);
  });

  it('body of 5000 chars is valid, 5001 is invalid', () => {
    const inj = inject();
    expect(fieldErrors(inj, { ...ok, body: 'b'.repeat(5000) })).toEqual([]);
    expect(fieldErrors(inj, { ...ok, body: 'b'.repeat(5001) }).length).toBeGreaterThan(0);
  });

  it('fgPosts.create enforces the rules with VALIDATION and details', () => {
    const inj = inject();
    fixtures.signIn(inj, fixtures.user(inj));
    const posts = inj.get('fgPosts');
    let err;
    try {
      posts.create('text', { title: '', body: '' });
    } catch (e) {
      err = e;
    }
    expect(err.code).toBe('VALIDATION');
    expect(err.details.length).toBe(2);
    expect(posts.create('text', ok).type).toBe('text');
  });
});

describe('text form (frozen form API with ngMessages)', () => {
  it('exposes fields, errors, submit and cancel', () => {
    const { form } = openForm(inject());
    expect(Object.keys(form.fields)).toEqual(expect.arrayContaining(['title', 'subject', 'body', 'media']));
    expect(form.errors).toEqual([]);
    expect(typeof form.submit).toBe('function');
    expect(typeof form.cancel).toBe('function');
  });

  it('shows a required message for the title once touched and empty', () => {
    const inj = inject();
    const { el } = openForm(inj);
    setValue(el, 'input[name=title]', 'x');
    setValue(el, 'input[name=title]', '');
    flush(inj);
    expect(el[0].querySelector('[ng-message=required]')).not.toBeNull();
    expect(el[0].querySelector('.fg-error-title')).not.toBeNull();
  });

  it('title over 120 chars shows the maxlength message; 120 shows none', () => {
    const inj = inject();
    const { el } = openForm(inj);
    setValue(el, 'input[name=title]', 'a'.repeat(121));
    flush(inj);
    expect(el[0].querySelector('.fg-error-title [ng-message=maxlength]')).not.toBeNull();
    setValue(el, 'input[name=title]', 'a'.repeat(120));
    flush(inj);
    expect(el[0].querySelector('.fg-error-title [ng-message=maxlength]')).toBeNull();
  });

  it('body required message', () => {
    const inj = inject();
    const { el } = openForm(inj);
    setValue(el, 'textarea[name=body]', 'x');
    setValue(el, 'textarea[name=body]', '');
    flush(inj);
    expect(el[0].querySelector('.fg-error-body [ng-message=required]')).not.toBeNull();
  });

  it('body over 5000 chars shows the maxlength message; 5000 shows none', () => {
    const inj = inject();
    const { el } = openForm(inj);
    setValue(el, 'textarea[name=body]', 'b'.repeat(5001));
    flush(inj);
    expect(el[0].querySelector('.fg-error-body [ng-message=maxlength]')).not.toBeNull();
    setValue(el, 'textarea[name=body]', 'b'.repeat(5000));
    flush(inj);
    expect(el[0].querySelector('.fg-error-body [ng-message=maxlength]')).toBeNull();
  });

  it('submit creates the post and closes the modal with it', () => {
    const inj = inject();
    fixtures.signIn(inj, fixtures.user(inj));
    const { form, modal } = openForm(inj);
    form.fields.title = 'Hi';
    form.fields.body = 'There';
    form.submit();
    expect(modal.close).toHaveBeenCalledTimes(1);
    const post = modal.close.mock.calls[0][0];
    expect(post).toMatchObject({ type: 'text', title: 'Hi', body: 'There' });
    expect(inj.get('fgPosts').get(post.id)).toBeTruthy();
  });

  it('submit with invalid fields sets form.errors from err.details and does not close', () => {
    const inj = inject();
    fixtures.signIn(inj, fixtures.user(inj));
    const { form, modal } = openForm(inj);
    form.submit();
    expect(form.errors.length).toBe(2);
    expect(modal.close).not.toHaveBeenCalled();
  });

  it('cancel dismisses the modal', () => {
    const { form, modal } = openForm(inject());
    form.cancel();
    expect(modal.dismiss).toHaveBeenCalledWith('cancel');
  });
});

describe('text body template', () => {
  it('renders the post title and text content inside <fg-post-card>', () => {
    const inj = inject();
    const post = fixtures.post(inj, 'text', { title: 'My title', body: 'Line of text' });
    const el = compile(inj, '<fg-post-card item="item"></fg-post-card>', {
      item: { post, ownerName: 'Ann', sources: ['own'] },
    });
    const body = el[0].querySelector('.fg-card__body');
    expect(body.textContent).toContain('My title');
    expect(body.textContent).toContain('Line of text');
  });
});
