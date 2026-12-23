import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAuthCallbackUrl,
  classifyAuthCallbackError,
  classifyMagicLinkSendError,
  getCallbackNoticeFromQueryParam,
  parseAuthCallbackUrl,
  sanitizeInternalNextPath,
  validateEmailAddress,
} from '../lib/supabase/auth-helpers.ts';

test('validateEmailAddress normalizes valid emails and rejects invalid input', () => {
  assert.deepEqual(validateEmailAddress('  Alex.Rivera@Example.COM '), {
    valid: true,
    email: 'alex.rivera@example.com',
  });

  const empty = validateEmailAddress('   ');
  assert.equal(empty.valid, false);

  const missingDomain = validateEmailAddress('user@localhost');
  assert.equal(missingDomain.valid, false);

  const withSpaces = validateEmailAddress('user name@example.com');
  assert.equal(withSpaces.valid, false);
});

test('sanitizeInternalNextPath blocks open redirects and preserves safe relative paths', () => {
  assert.equal(sanitizeInternalNextPath('/'), '/');
  assert.equal(sanitizeInternalNextPath('/settings?tab=general'), '/settings?tab=general');
  assert.equal(sanitizeInternalNextPath('https://evil.com/steal'), '/');
  assert.equal(sanitizeInternalNextPath('//evil.com/steal'), '/');
  assert.equal(sanitizeInternalNextPath('/\\evil.com'), '/');
  assert.equal(sanitizeInternalNextPath('javascript:alert(1)'), '/');
  assert.equal(sanitizeInternalNextPath('/\nLocation: https://evil.com'), '/');
  assert.equal(sanitizeInternalNextPath(null), '/');
});

test('buildAuthCallbackUrl produces canonical callback URL with safe next path', () => {
  assert.equal(
    buildAuthCallbackUrl('https://alder.example.com/', '/'),
    'https://alder.example.com/auth/callback'
  );
  assert.equal(
    buildAuthCallbackUrl('https://alder.example.com', '/settings'),
    'https://alder.example.com/auth/callback?next=%2Fsettings'
  );
  assert.equal(
    buildAuthCallbackUrl('https://alder.example.com', '//evil.com'),
    'https://alder.example.com/auth/callback'
  );
});

test('parseAuthCallbackUrl extracts PKCE code, OTP token_hash, hash errors, and safe next', () => {
  const pkce = parseAuthCallbackUrl(
    'https://alder.example.com/auth/callback?code=abc-123&next=%2Fhistory'
  );
  assert.equal(pkce.code, 'abc-123');
  assert.equal(pkce.nextPath, '/history');
  assert.equal(pkce.error, null);

  const otp = parseAuthCallbackUrl(
    'https://alder.example.com/auth/callback?token_hash=th_999&type=email_change&next=//evil.com'
  );
  assert.equal(otp.tokenHash, 'th_999');
  assert.equal(otp.otpType, 'email_change');
  assert.equal(otp.nextPath, '/');

  const hashErr = parseAuthCallbackUrl(
    'https://alder.example.com/auth/callback#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired'
  );
  assert.equal(hashErr.error, 'access_denied');
  assert.equal(hashErr.errorCode, 'otp_expired');
  assert.match(hashErr.errorDescription ?? '', /expired/i);
});

test('classifyAuthCallbackError maps expired, pkce mismatch, used/invalid, and network errors cleanly', () => {
  assert.equal(
    classifyAuthCallbackError({ errorCode: 'otp_expired' }).reason,
    'expired'
  );
  assert.equal(
    classifyAuthCallbackError({ message: 'both auth code and code verifier should be non-empty' }).reason,
    'pkce_mismatch'
  );
  assert.equal(
    classifyAuthCallbackError({ errorCode: 'flow_state_not_found' }).reason,
    'pkce_mismatch'
  );
  assert.equal(
    classifyAuthCallbackError({ error: 'access_denied' }).reason,
    'access_denied'
  );
  assert.equal(
    classifyAuthCallbackError({ message: 'Token has already been used' }).reason,
    'used_or_invalid'
  );
  assert.equal(
    classifyAuthCallbackError({ message: 'Failed to fetch' }).reason,
    'network'
  );
});

test('classifyMagicLinkSendError distinguishes existing email conflict and rate limits', () => {
  assert.equal(
    classifyMagicLinkSendError({ code: 'email_exists', message: 'A user with this email address has already been registered' }).code,
    'email_exists'
  );
  assert.equal(
    classifyMagicLinkSendError({ status: 429, message: 'For security purposes, you can only request this once every 60 seconds' }).code,
    'rate_limited'
  );
  assert.equal(
    classifyMagicLinkSendError({ message: 'Unable to validate email address: invalid format' }).code,
    'invalid_email'
  );
});

test('getCallbackNoticeFromQueryParam strictly allows known error enums only', () => {
  assert.ok(getCallbackNoticeFromQueryParam('expired'));
  assert.ok(getCallbackNoticeFromQueryParam('pkce_mismatch'));
  assert.equal(getCallbackNoticeFromQueryParam('<script>alert(1)</script>'), null);
  assert.equal(getCallbackNoticeFromQueryParam('arbitrary text'), null);
});
