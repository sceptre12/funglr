import { describe, it, expect } from 'vitest';
import { inject } from '@test/ng';

const valid = { firstname: 'Ada', lastname: 'Lovelace', email: 'ada@example.test', password: 'secret1' };

function codeOf(fn) {
  try {
    fn();
  } catch (e) {
    return e.code;
  }
  return 'no error';
}

describe('fgAuth', () => {
  it('registers a user', () => {
    const inj = inject();
    const user = inj.get('fgAuth').register(valid);
    expect(user.id).toBeTruthy();
    expect(user.email).toBe('ada@example.test');
    expect(inj.get('fgUsers').get(user.id).firstname).toBe('Ada');
  });

  it('rejects a duplicate email with CONFLICT', () => {
    const auth = inject().get('fgAuth');
    auth.register(valid);
    expect(codeOf(() => auth.register({ ...valid, firstname: 'Other' }))).toBe('CONFLICT');
    expect(codeOf(() => auth.register({ ...valid, email: 'ADA@example.test' }))).toBe('CONFLICT');
  });

  it('rejects a bad email with VALIDATION', () => {
    const auth = inject().get('fgAuth');
    expect(codeOf(() => auth.register({ ...valid, email: 'not-an-email' }))).toBe('VALIDATION');
    expect(codeOf(() => auth.register({ ...valid, email: '' }))).toBe('VALIDATION');
  });

  it('rejects a password shorter than 6 with VALIDATION and accepts exactly 6', () => {
    const auth = inject().get('fgAuth');
    expect(codeOf(() => auth.register({ ...valid, password: '12345' }))).toBe('VALIDATION');
    expect(codeOf(() => auth.register({ ...valid, password: '123456' }))).toBe('no error');
  });

  it('never stores the password: passwordHash !== password', () => {
    const user = inject().get('fgAuth').register(valid);
    expect(user.passwordHash).toBeTruthy();
    expect(user.passwordHash).not.toBe(valid.password);
  });

  it('rejects a wrong password and an unknown email with AUTH', () => {
    const auth = inject().get('fgAuth');
    auth.register(valid);
    expect(codeOf(() => auth.login(valid.email, 'wrong-pass'))).toBe('AUTH');
    expect(codeOf(() => auth.login('nobody@example.test', 'secret1'))).toBe('AUTH');
  });

  it('login starts the session', () => {
    const inj = inject();
    const auth = inj.get('fgAuth');
    const user = auth.register(valid);
    expect(inj.get('fgSession').currentUserId()).toBe(null);
    const back = auth.login(valid.email, valid.password);
    expect(back.id).toBe(user.id);
    expect(inj.get('fgSession').currentUserId()).toBe(user.id);
  });

  it('logout ends the session', () => {
    const inj = inject();
    const auth = inj.get('fgAuth');
    auth.register(valid);
    auth.login(valid.email, valid.password);
    auth.logout();
    expect(inj.get('fgSession').currentUserId()).toBe(null);
    expect(inj.get('fgSession').currentUser()).toBe(null);
  });

  it('registers the guest nav entries SignUp and Login', () => {
    const guest = inject().get('fgNav').list('guest');
    expect(guest.find((e) => e.label === 'SignUp').state).toBe('funglr.signup');
    expect(guest.find((e) => e.label === 'Login').state).toBe('funglr.login');
  });
});
