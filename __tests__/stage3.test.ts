import { signInMessage, signUpProblem, isEmailShaped } from '../src/core/utils/auth-message';
import { storagePath } from '../src/core/utils/storage-path';
import { daysLeft, listingStatus } from '../src/features/marketplace/utils/listing-status';
import { endAfterMove } from '../src/features/schedule/utils/schedule.utils';

const now = new Date('2026-12-24T12:00:00Z');
const listing = (over = {}) => ({ isActive: true, soldAt: null, expiresAt: '2027-01-03T12:00:00Z', ...over });

describe('auth messages', () => {
  it('points at the field that has the problem', () => {
    expect(signUpProblem({ message: 'User already registered' }).field).toBe('email');
    expect(signUpProblem({ message: 'Password should be at least 6 characters.' }).field).toBe('password');
    expect(signUpProblem({ message: 'Email address "x" is invalid', code: 'email_address_invalid' }).field).toBe('email');
    expect(signUpProblem({ message: 'email rate limit exceeded', status: 429 }).field).toBeUndefined();
    expect(signUpProblem({ message: 'Network request failed' }).message).toMatch(/conexión/);
  });
  it('never shows English when signing in', () => {
    expect(signInMessage({ message: 'Invalid login credentials' })).toMatch(/no son correctos/);
    expect(signInMessage({ message: 'Email not confirmed' })).toMatch(/confirmar/);
    expect(signInMessage({ message: 'Something odd' })).toMatch(/No pudimos/);
  });
  it('checks the shape of the email', () => {
    expect(isEmailShaped(' ana@espe.edu.ec ')).toBe(true);
    expect(isEmailShaped('ana@espe')).toBe(false);
  });
});

describe('listing status', () => {
  it('goes from most to least serious', () => {
    expect(listingStatus(listing(), now)).toBe('active');
    expect(listingStatus(listing({ expiresAt: '2026-12-24T12:00:00Z' }), now)).toBe('expired');
    expect(listingStatus(listing({ soldAt: '2026-12-01T00:00:00Z', expiresAt: '2026-12-02T00:00:00Z' }), now)).toBe('sold');
    expect(listingStatus(listing({ isActive: false, soldAt: '2026-12-01T00:00:00Z' }), now)).toBe('removed');
  });
  it('counts the days left', () => {
    expect(daysLeft(listing(), now)).toBe(10);
    expect(daysLeft(listing({ expiresAt: '2026-12-24T13:00:00Z' }), now)).toBe(1);
    expect(daysLeft(listing({ expiresAt: '2026-12-01T13:00:00Z' }), now)).toBe(0);
  });
});

it('finds the storage path of a photo only in its own bucket', () => {
  const url = 'https://x.supabase.co/storage/v1/object/public/posts/u1/1%20a.jpg?t=1';
  expect(storagePath(url, 'posts')).toBe('u1/1 a.jpg');
  expect(storagePath(url, 'events')).toBeNull();
});

it('keeps the length of a class when its start moves', () => {
  expect(endAfterMove('07:00', '09:00', '09:15')).toBe('11:15');
  expect(endAfterMove('07:00', '09:00', '22:30')).toBe('23:55');
});
