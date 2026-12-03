import { describe, it, expect } from 'vitest';
import { inject, flush, compile, fixtures } from '@test/ng';

function texts(el, selector) {
  return Array.from(el[0].querySelectorAll(selector)).map((n) => n.textContent.trim());
}

function page(inj, url) {
  const $templateCache = inj.get('$templateCache');
  return compile(inj, $templateCache.get(url));
}

function withAuth(calls) {
  return [
    '$provide',
    function ($provide) {
      $provide.value('fgAuth', {
        logout() {
          calls.push('logout');
        },
      });
    },
  ];
}

describe('nav entries registered by app/main', () => {
  it('registers Home, About and Contact as public entries', () => {
    const nav = inject().get('fgNav');
    const labels = nav.list('public').map((e) => e.label);
    expect(labels).toEqual(expect.arrayContaining(['Home', 'About', 'Contact']));
    expect(nav.list('public').find((e) => e.label === 'Home').state).toBe('funglr.home');
  });
});

describe('nav bar', () => {
  const NAV = 'app/main/include/nav.html';

  it('shows public and guest entries (and no Log Out) when signed out', () => {
    const inj = inject();
    inj.get('fgNav').register({ id: 'spec-guest', label: 'SpecGuest', state: 'funglr.login', section: 'guest', order: 1 });
    inj.get('fgNav').register({ id: 'spec-user', label: 'SpecUser', state: 'funglr.user.feed', section: 'user', order: 1 });
    const el = page(inj, NAV);
    const links = texts(el, 'a');
    expect(links).toContain('Home');
    expect(links).toContain('SpecGuest');
    expect(links).not.toContain('SpecUser');
    expect(links).not.toContain('Log Out');
  });

  it('shows public and user entries plus Log Out when signed in', () => {
    const inj = inject();
    inj.get('fgNav').register({ id: 'spec-guest', label: 'SpecGuest', state: 'funglr.login', section: 'guest', order: 1 });
    inj.get('fgNav').register({ id: 'spec-user', label: 'SpecUser', state: 'funglr.user.feed', section: 'user', order: 1 });
    fixtures.signIn(inj, fixtures.user(inj));
    const links = texts(page(inj, NAV), 'a');
    expect(links).toContain('Home');
    expect(links).toContain('SpecUser');
    expect(links).toContain('Log Out');
    expect(links).not.toContain('SpecGuest');
  });

  it('updates on login and logout without being recompiled', () => {
    const inj = inject();
    inj.get('fgNav').register({ id: 'spec-guest', label: 'SpecGuest', state: 'funglr.login', section: 'guest', order: 1 });
    inj.get('fgNav').register({ id: 'spec-user', label: 'SpecUser', state: 'funglr.user.feed', section: 'user', order: 1 });
    const el = page(inj, NAV);
    expect(texts(el, 'a')).toContain('SpecGuest');
    const u = fixtures.user(inj);
    inj.get('fgSession').start(u.id);
    flush(inj);
    expect(texts(el, 'a')).toContain('SpecUser');
    expect(texts(el, 'a')).toContain('Log Out');
    expect(texts(el, 'a')).not.toContain('SpecGuest');
    inj.get('fgSession').end();
    flush(inj);
    expect(texts(el, 'a')).toContain('SpecGuest');
    expect(texts(el, 'a')).not.toContain('SpecUser');
    expect(texts(el, 'a')).not.toContain('Log Out');
  });

  it('logout calls fgAuth.logout() and then goes to funglr.home', () => {
    const calls = [];
    const inj = inject([withAuth(calls)]);
    const $state = inj.get('$state');
    $state.go = (name) => {
      calls.push('go:' + name);
    };
    fixtures.signIn(inj, fixtures.user(inj));
    const el = page(inj, 'app/main/include/nav.html');
    const logout = Array.from(el[0].querySelectorAll('a')).find((a) => a.textContent.trim() === 'Log Out');
    logout.click();
    flush(inj);
    expect(calls).toEqual(['logout', 'go:funglr.home']);
  });
});

describe('footer', () => {
  const FOOTER = 'app/main/include/footer.html';

  it('renders public entries and the guest entries when signed out', () => {
    const inj = inject();
    inj.get('fgNav').register({ id: 'spec-guest', label: 'SpecGuest', state: 'funglr.login', section: 'guest', order: 1 });
    inj.get('fgNav').register({ id: 'spec-user', label: 'SpecUser', state: 'funglr.user.feed', section: 'user', order: 1 });
    const links = texts(page(inj, FOOTER), 'a');
    expect(links).toContain('About');
    expect(links).toContain('SpecGuest');
    expect(links).not.toContain('SpecUser');
  });

  it('updates to the user entries on login and back on logout', () => {
    const inj = inject();
    inj.get('fgNav').register({ id: 'spec-guest', label: 'SpecGuest', state: 'funglr.login', section: 'guest', order: 1 });
    inj.get('fgNav').register({ id: 'spec-user', label: 'SpecUser', state: 'funglr.user.feed', section: 'user', order: 1 });
    const el = page(inj, FOOTER);
    const u = fixtures.user(inj);
    inj.get('fgSession').start(u.id);
    flush(inj);
    expect(texts(el, 'a')).toContain('SpecUser');
    expect(texts(el, 'a')).not.toContain('SpecGuest');
    inj.get('fgSession').end();
    flush(inj);
    expect(texts(el, 'a')).toContain('SpecGuest');
    expect(texts(el, 'a')).not.toContain('SpecUser');
  });
});

describe('static pages', () => {
  it('home has signup and login CTAs for guests and none when signed in', () => {
    const inj = inject();
    const el = page(inj, 'app/main/views/main.html');
    const hrefs = Array.from(el[0].querySelectorAll('a[ui-sref]')).map((a) => a.getAttribute('ui-sref'));
    expect(hrefs).toContain('funglr.signup');
    expect(hrefs).toContain('funglr.login');
    const cta = el[0].querySelector('a[ui-sref="funglr.signup"]');
    expect(cta.closest('.ng-hide')).toBeNull();
    fixtures.signIn(inj, fixtures.user(inj));
    expect(cta.closest('.ng-hide')).not.toBeNull();
  });

  it('about renders static text', () => {
    const el = page(inject(), 'app/main/views/about.html');
    expect(el[0].textContent).toMatch(/Funglr/);
    expect(el[0].textContent.trim().length).toBeGreaterThan(80);
    expect(el[0].textContent).not.toMatch(/fvwegf/);
  });

  it('contact renders static text and has no form', () => {
    const el = page(inject(), 'app/main/views/contact.html');
    expect(el[0].textContent.trim().length).toBeGreaterThan(40);
    expect(el[0].textContent).not.toMatch(/wefwef/);
    expect(el[0].querySelector('form, input, textarea, button, select')).toBeNull();
  });
});
