import { describe, it, expect, vi } from 'vitest';
import { inject, flush, compile } from '@test/ng';

const valid = { firstname: 'Ada', lastname: 'Lovelace', email: 'ada@example.test', password: 'secret1' };

function setup() {
  const inj = inject();
  const $state = inj.get('$state');
  $state.go = vi.fn();
  return { inj, $state, $controller: inj.get('$controller') };
}

describe('signup controller', () => {
  it('shows the error when registration fails', () => {
    const { $controller } = setup();
    const ctrl = $controller('SignUpController');
    ctrl.user = { ...valid, password: '123' };
    ctrl.register();
    expect(ctrl.error).toContain('at least 6');
  });

  it('renders the error in the signup template', () => {
    const { inj } = setup();
    inj.get('fgAuth').register(valid);
    const el = compile(inj, '<div ng-controller="SignUpController as signUp"><div ng-include="\'app/auth/signup.html\'"></div></div>');
    const scope = el.find('form').scope();
    scope.signUp.user = { ...valid };
    scope.signUp.register();
    flush(inj);
    expect(el.text()).toContain('already registered');
  });

  it('registers, signs in and goes to the feed', () => {
    const { inj, $state, $controller } = setup();
    const ctrl = $controller('SignUpController');
    ctrl.user = { ...valid };
    ctrl.register();
    expect(ctrl.error).toBe(null);
    expect(inj.get('fgSession').currentUser().email).toBe(valid.email);
    expect($state.go).toHaveBeenCalledWith('funglr.user.feed');
  });
});

describe('login controller', () => {
  it('shows the error for a wrong password and stays put', () => {
    const { inj, $state, $controller } = setup();
    inj.get('fgAuth').register(valid);
    const ctrl = $controller('LoginController');
    ctrl.user = { email: valid.email, password: 'nope-nope' };
    ctrl.login();
    expect(ctrl.error).toContain('Wrong');
    expect($state.go).not.toHaveBeenCalled();
    expect(inj.get('fgSession').currentUserId()).toBe(null);
  });

  it('goes to funglr.user.feed when there is no return target', () => {
    const { inj, $state, $controller } = setup();
    inj.get('fgAuth').register(valid);
    const ctrl = $controller('LoginController');
    ctrl.user = { email: valid.email, password: valid.password };
    ctrl.login();
    expect($state.go).toHaveBeenCalledWith('funglr.user.feed');
  });

  it('goes to consumeReturnTo() when one was set', () => {
    const { inj, $state, $controller } = setup();
    inj.get('fgAuth').register(valid);
    inj.get('fgSession').setReturnTo('funglr.user.people', { a: 1 });
    const ctrl = $controller('LoginController');
    ctrl.user = { email: valid.email, password: valid.password };
    ctrl.login();
    expect($state.go).toHaveBeenCalledWith('funglr.user.people', { a: 1 });
    expect(inj.get('fgSession').consumeReturnTo()).toBe(null);
  });
});
