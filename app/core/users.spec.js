import { describe, it, expect } from 'vitest';
import { inject, fixtures } from '@test/ng';

describe('fgUsers', () => {
  it('reads users and formats display names', () => {
    const inj = inject();
    const users = inj.get('fgUsers');
    const ann = fixtures.user(inj, { firstname: 'Ann', lastname: 'Lee', email: 'ann@example.test' });
    expect(users.get(ann.id)).toEqual(ann);
    expect(users.get('missing')).toBeNull();
    expect(users.list()).toEqual([ann]);
    expect(users.displayName(ann.id)).toBe('Ann Lee');
    expect(users.displayName('missing')).toBe('Unknown');
  });

  it('is read-only', () => {
    const users = inject().get('fgUsers');
    expect(Object.keys(users).sort()).toEqual(['displayName', 'get', 'list']);
  });
});

describe('FgError', () => {
  it('carries code, message and details and is an Error', () => {
    const FgError = inject().get('FgError');
    const err = new FgError('VALIDATION', 'bad', ['x']);
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(FgError);
    expect(err.name).toBe('FgError');
    expect(err.code).toBe('VALIDATION');
    expect(err.message).toBe('bad');
    expect(err.details).toEqual(['x']);
    expect(FgError.CODES).toEqual(['VALIDATION', 'NOT_FOUND', 'FORBIDDEN', 'AUTH', 'CONFLICT', 'QUOTA', 'NOT_IMPLEMENTED']);
  });
});
