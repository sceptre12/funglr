import { describe, it, expect, vi } from 'vitest';
import { inject, compile, flush, fixtures } from '@test/ng';

const MB = 1024 * 1024;

function signedIn() {
  const inj = inject();
  fixtures.signIn(inj, fixtures.user(inj));
  return inj;
}

function validAudio(inj, overrides) {
  return Object.assign({ title: 'My song', media: fixtures.file('audio/mpeg', 1000) }, overrides);
}

describe('audio post type registration', () => {
  it('registers audio with its form, controller and body template', () => {
    const def = inject().get('fgPostTypes').get('audio');
    expect(def).toBeTruthy();
    expect(def.formTemplateUrl).toBe('app/posts/audio/audio-form.html');
    expect(def.formController).toBe('AudioFormCtrl');
    expect(def.bodyTemplateUrl).toBe('app/posts/audio/audio-body.html');
  });

  it('the form file input accepts audio/*', () => {
    const inj = inject();
    const tpl = inj.get('$templateCache').get('app/posts/audio/audio-form.html');
    const el = compile(inj, tpl, { form: { fields: {}, errors: [] } });
    const input = el[0].querySelector('input[type=file]');
    expect(input.getAttribute('accept')).toBe('audio/*');
  });
});

describe('audio validation', () => {
  it('accepts a valid post', () => {
    const inj = signedIn();
    const post = inj.get('fgPosts').create('audio', validAudio(inj));
    expect(post.type).toBe('audio');
    expect(post.media.mime).toBe('audio/mpeg');
  });

  it('accepts exactly 1 MB', () => {
    const inj = signedIn();
    expect(() => inj.get('fgPosts').create('audio', validAudio(inj, { media: fixtures.file('audio/ogg', MB) }))).not.toThrow();
  });

  it('rejects an oversize file (over 1 MB)', () => {
    const inj = signedIn();
    expect(() => inj.get('fgPosts').create('audio', validAudio(inj, { media: fixtures.file('audio/mpeg', MB + 1) }))).toThrow(
      expect.objectContaining({ code: 'VALIDATION', details: ['The audio file must be at most 1 MB.'] }),
    );
  });

  it('rejects a wrong mime type', () => {
    const inj = signedIn();
    expect(() => inj.get('fgPosts').create('audio', validAudio(inj, { media: fixtures.file('image/png', 100) }))).toThrow(
      expect.objectContaining({ code: 'VALIDATION', details: ['The file must be audio.'] }),
    );
  });

  it('requires a media file', () => {
    const inj = signedIn();
    expect(() => inj.get('fgPosts').create('audio', { title: 'No file' })).toThrow(
      expect.objectContaining({ code: 'VALIDATION', details: ['An audio file is required.'] }),
    );
  });

  it('requires a title (empty and whitespace)', () => {
    const inj = signedIn();
    const posts = inj.get('fgPosts');
    expect(() => posts.create('audio', validAudio(inj, { title: '' }))).toThrow(expect.objectContaining({ code: 'VALIDATION' }));
    expect(() => posts.create('audio', validAudio(inj, { title: '   ' }))).toThrow(
      expect.objectContaining({ details: ['A title is required.'] }),
    );
  });
});

describe('AudioFormCtrl', () => {
  function makeCtrl(inj) {
    const modal = { close: vi.fn(), dismiss: vi.fn() };
    const ctrl = inj.get('$controller')('AudioFormCtrl', { $uibModalInstance: modal, postType: 'audio' });
    return { ctrl, modal };
  }

  it('submits a valid post and closes the modal with it', () => {
    const inj = signedIn();
    const { ctrl, modal } = makeCtrl(inj);
    Object.assign(ctrl.fields, validAudio(inj));
    ctrl.submit();
    expect(modal.close).toHaveBeenCalledTimes(1);
    expect(modal.close.mock.calls[0][0].type).toBe('audio');
    expect(ctrl.errors).toEqual([]);
  });

  it('sets form.errors on an oversize file and does not close', () => {
    const inj = signedIn();
    const { ctrl, modal } = makeCtrl(inj);
    Object.assign(ctrl.fields, validAudio(inj, { media: fixtures.file('audio/mpeg', MB + 1) }));
    ctrl.submit();
    expect(ctrl.errors).toEqual(['The audio file must be at most 1 MB.']);
    expect(modal.close).not.toHaveBeenCalled();
  });

  it('cancel dismisses the modal', () => {
    const { ctrl, modal } = makeCtrl(signedIn());
    ctrl.cancel();
    expect(modal.dismiss).toHaveBeenCalledWith('cancel');
  });
});

describe('audio body render', () => {
  it('renders <audio controls> with the media data URL and the title in a post card', () => {
    const inj = signedIn();
    const post = fixtures.post(inj, 'audio', { title: 'Lullaby', media: fixtures.file('audio/mpeg', 10) });
    const el = compile(inj, '<fg-post-card item="item"></fg-post-card>', { item: { post, ownerName: 'Test', sources: ['own'] } });
    flush(inj);
    const audio = el[0].querySelector('audio');
    expect(audio).toBeTruthy();
    expect(audio.hasAttribute('controls')).toBe(true);
    expect(audio.getAttribute('src')).toBe(post.media.dataUrl);
    expect(el[0].textContent).toContain('Lullaby');
  });
});
