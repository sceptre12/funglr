import { describe, it, expect } from 'vitest';
import { inject, flush, compile, fixtures } from '@test/ng';

angular.module('specProfileType', []).run([
  '$templateCache',
  'fgPostTypes',
  ($templateCache, fgPostTypes) => {
    $templateCache.put('spec/profile-body.html', '<p class="spec-body">{{post.body}}</p>');
    fgPostTypes.register('spec-note', { label: 'Spec note', bodyTemplateUrl: 'spec/profile-body.html', validate: () => [] });
  },
]);

function page(inj, params) {
  const $stateParams = Object.assign({}, params);
  const scope = inj.get('$rootScope').$new();
  const ctrl = inj.get('$controller')('FgProfileController', { $scope: scope, $stateParams });
  return compile(inj, '<div><div ng-include="\'app/profile/profile.html\'"></div></div>', { profile: ctrl });
}

describe('profile page', () => {
  it('loads module funglr.profile and registers state funglr.user.profile', () => {
    const inj = inject();
    expect(() => angular.module('funglr.profile')).not.toThrow();
    expect(inj.get('$state').get('funglr.user.profile')).toBeTruthy();
    expect(inj.has('FgProfileController')).toBe(false); // controllers are not injectable services
    expect(angular.module('funglr').requires).toContain('funglr.profile');
  });

  it('defaults to the signed-in user when no userId is given', () => {
    const inj = inject(['specProfileType']);
    const me = fixtures.user(inj, { firstname: 'Me', lastname: 'Self' });
    const other = fixtures.user(inj, { firstname: 'Other', lastname: 'Person' });
    fixtures.signIn(inj, me);
    const el = page(inj, {});
    expect(el[0].querySelector('.fg-profile__name').textContent).toBe('Me Self');
    const el2 = page(inj, { userId: other.id });
    expect(el2[0].querySelector('.fg-profile__name').textContent).toBe('Other Person');
  });

  it('shows the name', () => {
    const inj = inject(['specProfileType']);
    const u = fixtures.user(inj, { firstname: 'Ada', lastname: 'Lovelace' });
    const el = page(inj, { userId: u.id });
    expect(el.text()).toContain('Ada Lovelace');
  });

  it('shows the joined date', () => {
    const inj = inject(['specProfileType']);
    const u = fixtures.user(inj);
    const el = page(inj, { userId: u.id });
    const shown = el[0].querySelector('.fg-profile__joined').textContent;
    const expected = inj.get('$filter')('date')(u.createdAt, 'mediumDate');
    expect(shown).toBe(expected);
    expect(shown).not.toBe('');
  });

  it('shows the post count of that user only', () => {
    const inj = inject(['specProfileType']);
    const u = fixtures.user(inj);
    const v = fixtures.user(inj);
    fixtures.post(inj, 'spec-note', {}, u.id);
    fixtures.post(inj, 'spec-note', {}, u.id);
    fixtures.post(inj, 'spec-note', {}, v.id);
    const el = page(inj, { userId: u.id });
    expect(el[0].querySelector('.fg-profile__count').textContent).toBe('2');
  });

  it('renders that user\'s posts as cards, newest first', () => {
    const inj = inject(['specProfileType']);
    const u = fixtures.user(inj, { firstname: 'Ann', lastname: 'Lee' });
    const v = fixtures.user(inj);
    fixtures.post(inj, 'spec-note', { title: 'old', body: 'old body', createdAt: 1000 }, u.id);
    fixtures.post(inj, 'spec-note', { title: 'new', body: 'new body', createdAt: 2000 }, u.id);
    fixtures.post(inj, 'spec-note', { body: 'not mine' }, v.id);
    const el = page(inj, { userId: u.id });
    flush(inj);
    const cards = el[0].querySelectorAll('fg-post-card .fg-card');
    expect(cards.length).toBe(2);
    expect([...el[0].querySelectorAll('.spec-body')].map((n) => n.textContent)).toEqual(['new body', 'old body']);
    expect(cards[0].querySelector('.fg-card__owner').textContent).toBe('Ann Lee');
  });

  it('registers a user-section nav entry labeled Profile', () => {
    const inj = inject();
    const entry = inj.get('fgNav').list('user').find((e) => e.id === 'profile');
    expect(entry).toMatchObject({ label: 'Profile', state: 'funglr.user.profile', section: 'user' });
    expect(inj.get('fgNav').list('guest').some((e) => e.label === 'Profile')).toBe(false);
  });

  it('shows a not-found message for an unknown user', () => {
    const inj = inject();
    const el = page(inj, { userId: 'nope' });
    expect(el[0].querySelector('.fg-profile__missing')).not.toBeNull();
  });
});
