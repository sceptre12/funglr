import { describe, it, expect } from 'vitest';
import { inject, compile, fixtures } from '@test/ng';

const SLOTS = [
  ['fgPostDelete', 'fg-post-delete'],
  ['fgPostLike', 'fg-post-like'],
  ['fgPostReblog', 'fg-post-reblog'],
  ['fgPostComments', 'fg-post-comments'],
];

angular.module('specCardType', []).run([
  '$templateCache',
  'fgPostTypes',
  ($templateCache, fgPostTypes) => {
    $templateCache.put('spec/body.html', '<p class="spec-body">{{post.body}}</p>');
    fgPostTypes.register('spec-note', { label: 'Spec note', bodyTemplateUrl: 'spec/body.html', validate: () => [] });
  },
]);

function feedItem(inj, ownerName = 'Ann Lee') {
  const post = fixtures.post(inj, 'spec-note', { body: 'hello body', title: 'Hello' });
  return { post, ownerName, sources: ['own'] };
}

const CARD = '<fg-post-card item="item"></fg-post-card>';

describe('<fg-post-card>', () => {
  it('renders the header and the type body', () => {
    const inj = inject(['specCardType']);
    const el = compile(inj, CARD, { item: feedItem(inj) });
    expect(el.find('header').text()).toContain('Ann Lee');
    expect(el[0].querySelector('.spec-body').textContent).toBe('hello body');
  });

  it('renders no body for an unregistered type', () => {
    const inj = inject();
    const item = { post: fixtures.post(inj, 'spec-unknown'), ownerName: 'X', sources: ['own'] };
    const el = compile(inj, CARD, { item });
    expect(el[0].querySelector('.fg-card__body')).toBeNull();
  });

  it('renders nothing for a slot whose directive is not registered', () => {
    const inj = inject(['specCardType']);
    const el = compile(inj, CARD, { item: feedItem(inj) });
    for (const [name, tag] of SLOTS) {
      if (!inj.has(`${name}Directive`)) expect(el[0].querySelector(tag)).toBeNull();
    }
  });

  it('renders every registered slot directive with the post bound', () => {
    // Slots that no row has registered yet get a spec directive; registered ones keep the row's directive.
    const missing = SLOTS.filter(([name]) => !inject().has(`${name}Directive`));
    const specSlots = [
      '$compileProvider',
      ($compileProvider) => {
        for (const [name] of missing) {
          $compileProvider.directive(name, () => ({
            restrict: 'E',
            scope: { post: '<' },
            template: `<span class="spec-slot">${name}:{{post.title}}</span>`,
          }));
        }
      },
    ];
    const inj = inject(['specCardType', specSlots]);
    const el = compile(inj, CARD, { item: feedItem(inj) });
    for (const [, tag] of SLOTS) expect(el[0].querySelector(tag)).not.toBeNull();
    const rendered = [...el[0].querySelectorAll('.spec-slot')].map((s) => s.textContent);
    for (const [name] of missing) expect(rendered).toContain(`${name}:Hello`);
  });
});
