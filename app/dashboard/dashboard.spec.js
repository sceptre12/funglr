import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { inject, flush, compile, fixtures } from '@test/ng';

function setup() {
  const inj = inject();
  const me = fixtures.signIn(inj, fixtures.user(inj));
  inj.get('fgPostTypes').register('dash-alpha', { label: 'Alpha' });
  inj.get('fgPostTypes').register('dash-beta', { label: 'Beta' });
  return { inj, me };
}

function view(inj) {
  const el = compile(inj, '<div ng-controller="FgDashboardController as dash"><div ng-include="\'app/dashboard/my-posts.html\'"></div></div>');
  return el;
}

const rows = (el) => Array.from(el[0].querySelectorAll('.fg-dashboard-row'));
const titles = (el) => rows(el).map((r) => r.querySelector('.fg-dashboard-title').textContent.trim());

describe('dashboard stubs', () => {
  it('the stub html files are deleted', () => {
    for (const f of ['dashboard.html', 'maindash.html', 'userdash.html', 'views/maincontent.html', 'views/userItems.html']) {
      expect(existsSync(`${__dirname}/${f}`)).toBe(false);
    }
  });
});

describe('funglr.user.dashboard', () => {
  it('is registered and points at the My posts template', () => {
    const { inj } = setup();
    const state = inj.get('$state').get('funglr.user.dashboard');
    expect(state.url).toBe('/dashboard');
    expect(inj.get('$templateCache').get(state.templateUrl)).toContain('My posts');
  });

  it('shows type, title and date of my posts only', () => {
    const { inj, me } = setup();
    fixtures.post(inj, 'dash-alpha', { title: 'Mine one', createdAt: 1000 }, me.id);
    fixtures.post(inj, 'dash-beta', { title: 'Mine two', createdAt: 2000 }, me.id);
    fixtures.post(inj, 'dash-alpha', { title: 'Not mine' }, fixtures.user(inj).id);
    const el = view(inj);
    flush(inj);
    expect(titles(el)).toEqual(['Mine two', 'Mine one']);
    const first = rows(el)[0];
    expect(first.querySelector('.fg-dashboard-type').textContent.trim()).toBe('Beta');
    expect(first.querySelector('.fg-dashboard-date').textContent.trim()).not.toBe('');
  });

  it('shows an empty state with no posts', () => {
    const { inj } = setup();
    const el = view(inj);
    expect(rows(el)).toHaveLength(0);
    expect(el[0].querySelector('.fg-dashboard-empty')).not.toBeNull();
  });

  it('delete removes the post from the store and the table', () => {
    const { inj, me } = setup();
    const a = fixtures.post(inj, 'dash-alpha', { title: 'Keep', createdAt: 1 }, me.id);
    const b = fixtures.post(inj, 'dash-alpha', { title: 'Drop', createdAt: 2 }, me.id);
    const el = view(inj);
    expect(titles(el)).toEqual(['Drop', 'Keep']);
    rows(el)[0].querySelector('.fg-dashboard-delete').click();
    flush(inj);
    expect(inj.get('fgStore').get('posts', b.id)).toBeNull();
    expect(inj.get('fgStore').get('posts', a.id)).not.toBeNull();
    expect(titles(el)).toEqual(['Keep']);
  });

  it('type filter narrows the table to one type', () => {
    const { inj, me } = setup();
    fixtures.post(inj, 'dash-alpha', { title: 'T1', createdAt: 1 }, me.id);
    fixtures.post(inj, 'dash-beta', { title: 'I1', createdAt: 2 }, me.id);
    const el = view(inj);
    const select = el[0].querySelector('.fg-dashboard-filter');
    const options = Array.from(select.querySelectorAll('option')).map((o) => o.getAttribute('value'));
    expect(options).toEqual(expect.arrayContaining(['', 'dash-alpha', 'dash-beta']));
    select.value = select.querySelector('option[value="dash-beta"]').value;
    angular.element(select).triggerHandler('change');
    flush(inj);
    expect(titles(el)).toEqual(['I1']);
    select.value = '';
    angular.element(select).triggerHandler('change');
    flush(inj);
    expect(titles(el)).toEqual(['I1', 'T1']);
  });

  it('registers the "My posts" nav entry for signed-in users', () => {
    const { inj } = setup();
    const entry = inj.get('fgNav').list('user').find((e) => e.id === 'dashboard');
    expect(entry).toMatchObject({ label: 'My posts', state: 'funglr.user.dashboard', section: 'user' });
    expect(inj.get('fgNav').list('guest').find((e) => e.id === 'dashboard')).toBeUndefined();
  });
});
