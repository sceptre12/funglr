import { describe, it, expect, vi } from 'vitest';
import { inject, compile, flush, fixtures } from '@test/ng';

function spyModal() {
  const open = vi.fn(() => ({ result: Promise.resolve(), close() {}, dismiss() {} }));
  return {
    open,
    module: [
      '$provide',
      ($provide) => {
        $provide.decorator('$uibModal', [
          '$delegate',
          ($delegate) => {
            $delegate.open = open;
            return $delegate;
          },
        ]);
      },
    ],
  };
}

function registerTypes(inj) {
  const types = inj.get('fgPostTypes');
  types.register('spec-a', {
    label: 'Spec A',
    icon: 'glyphicon glyphicon-font',
    formTemplateUrl: 'spec/a-form.html',
    formController: 'SpecAFormCtrl',
    bodyTemplateUrl: 'spec/a-body.html',
    validate: () => [],
  });
  types.register('spec-b', { label: 'Spec B', formTemplateUrl: 'spec/b-form.html', formController: 'SpecBFormCtrl' });
}

describe('fgComposer', () => {
  it('opens the type form through $uibModal with the frozen options', () => {
    const modal = spyModal();
    const inj = inject([modal.module]);
    registerTypes(inj);
    inj.get('fgComposer').open('spec-a');
    expect(modal.open).toHaveBeenCalledTimes(1);
    const opts = modal.open.mock.calls[0][0];
    expect(opts.templateUrl).toBe('spec/a-form.html');
    expect(opts.controller).toBe('SpecAFormCtrl');
    expect(opts.controllerAs).toBe('form');
    expect(opts.resolve.postType()).toBe('spec-a');
  });

  it('throws NOT_FOUND for an unregistered type', () => {
    const inj = inject([spyModal().module]);
    expect(() => inj.get('fgComposer').open('missing')).toThrow(expect.objectContaining({ code: 'NOT_FOUND' }));
  });
});

describe('<fg-composer-bar>', () => {
  it('shows one button per registered type and opens the composer for it', () => {
    const modal = spyModal();
    const inj = inject([modal.module]);
    const before = inj.get('fgPostTypes').list().length;
    registerTypes(inj);
    const el = compile(inj, '<fg-composer-bar></fg-composer-bar>');
    const buttons = [...el[0].querySelectorAll('button')];
    expect(buttons).toHaveLength(before + 2);
    const b = buttons.find((x) => x.textContent.includes('Spec B'));
    angular.element(b).triggerHandler('click');
    expect(modal.open.mock.calls[0][0].resolve.postType()).toBe('spec-b');
  });
});

describe('fg-file-data-url', () => {
  it('sets the model to {name, mime, size, dataUrl} for the chosen file', async () => {
    const inj = inject();
    const scope = { form: { fields: { media: null } } };
    const el = compile(inj, '<input type="file" fg-file-data-url accept="image/*" ng-model="form.fields.media">', scope);
    const file = new File(['abc'], 'pic.png', { type: 'image/png' });
    Object.defineProperty(el[0], 'files', { value: [file] });
    el[0].dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(scope.form.fields.media).toBeTruthy());
    expect(scope.form.fields.media).toEqual({ name: 'pic.png', mime: 'image/png', size: 3, dataUrl: 'data:image/png;base64,YWJj' });
  });

  it('clears the model when no file is chosen', () => {
    const inj = inject();
    const scope = { form: { fields: { media: fixtures.file('image/png', 4) } } };
    const el = compile(inj, '<input type="file" fg-file-data-url ng-model="form.fields.media">', scope);
    Object.defineProperty(el[0], 'files', { value: [] });
    el[0].dispatchEvent(new Event('change'));
    flush(inj);
    expect(scope.form.fields.media).toBeNull();
  });
});
