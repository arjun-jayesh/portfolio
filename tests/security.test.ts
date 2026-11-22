import { describe, it, expect, beforeEach } from 'vitest';
import {
  hmacSignHex,
  sha1Hex,
  timingSafeEqualHex,
  checkLoginLockout,
  recordLoginFailure,
  resetLoginLockout,
  createAdminSessionToken,
  verifyAdminSessionToken,
} from '../src/lib/auth';
import {
  isSafeExternalUrl,
  IdeaSubmissionSchema,
  ServiceLeadSchema,
  RedirectSchema,
  PaymentOrderSchema,
  CANONICAL_SERVICES,
} from '../src/lib/schemas';
import { isAllowedOrigin } from '../src/lib/csrf';

describe('Security & Cryptographic Primitives', () => {
  it('hmacSignHex produces deterministic SHA-256 signatures', async () => {
    const secret = 'test-secret-2026';
    const message = 'order_123|pay_456';
    const sig1 = await hmacSignHex(secret, message);
    const sig2 = await hmacSignHex(secret, message);

    expect(sig1).toBe(sig2);
    expect(sig1).toHaveLength(64); // 32 bytes hex encoded = 64 characters
  });

  it('sha1Hex produces correct 40-character SHA-1 hex for Cloudinary signatures', async () => {
    const payload = 'folder=kinbo_media&timestamp=1732300000secret_123';
    const hash = await sha1Hex(payload);

    expect(hash).toHaveLength(40);
    expect(/^[0-9a-f]{40}$/.test(hash)).toBe(true);
  });

  it('timingSafeEqualHex correctly identifies matching and non-matching hex strings', () => {
    expect(timingSafeEqualHex('abcdef', 'abcdef')).toBe(true);
    expect(timingSafeEqualHex('abcdef', 'abcdeg')).toBe(false);
    expect(timingSafeEqualHex('abcdef', 'abc')).toBe(false);
    expect(timingSafeEqualHex('', '')).toBe(true);
  });
});

describe('Authentication & Brute-Force Lockout', () => {
  const testIp = '198.51.100.42';

  beforeEach(() => {
    resetLoginLockout(testIp);
  });

  it('allows logins initially and tracks failed attempts', () => {
    const initial = checkLoginLockout(testIp);
    expect(initial.isLocked).toBe(false);

    // 4 failed attempts should not lock
    for (let i = 0; i < 4; i++) {
      recordLoginFailure(testIp);
    }
    expect(checkLoginLockout(testIp).isLocked).toBe(false);

    // 5th failed attempt locks out the IP
    recordLoginFailure(testIp);
    const locked = checkLoginLockout(testIp);
    expect(locked.isLocked).toBe(true);
    expect(locked.remainingMs).toBeGreaterThan(0);

    // Reset unlocks immediately
    resetLoginLockout(testIp);
    expect(checkLoginLockout(testIp).isLocked).toBe(false);
  });

  it('creates and verifies valid admin session tokens', async () => {
    const token = await createAdminSessionToken();
    expect(token.startsWith('admin.')).toBe(true);

    const isValid = await verifyAdminSessionToken(token);
    expect(isValid).toBe(true);

    // Tampered token must fail
    const tampered = token.slice(0, -4) + 'dead';
    expect(await verifyAdminSessionToken(tampered)).toBe(false);

    // Malformed token must fail
    expect(await verifyAdminSessionToken('invalid.token')).toBe(false);
    expect(await verifyAdminSessionToken(undefined)).toBe(false);
  });
});

describe('SSRF Protection (isSafeExternalUrl)', () => {
  it('blocks private IPv4 and loopback addresses', () => {
    expect(isSafeExternalUrl('http://localhost')).toBe(false);
    expect(isSafeExternalUrl('http://127.0.0.1/admin')).toBe(false);
    expect(isSafeExternalUrl('http://127.0.0.5:8080')).toBe(false);
    expect(isSafeExternalUrl('http://10.0.0.1')).toBe(false);
    expect(isSafeExternalUrl('http://172.16.0.1')).toBe(false);
    expect(isSafeExternalUrl('http://172.31.255.255')).toBe(false);
    expect(isSafeExternalUrl('http://192.168.1.1')).toBe(false);
    expect(isSafeExternalUrl('http://169.254.169.254/latest/meta-data')).toBe(false); // Cloud metadata
    expect(isSafeExternalUrl('http://0.0.0.0')).toBe(false);
  });

  it('blocks non-HTTP protocols (file:, gopher:, ftp:)', () => {
    expect(isSafeExternalUrl('file:///etc/passwd')).toBe(false);
    expect(isSafeExternalUrl('gopher://internal.network')).toBe(false);
    expect(isSafeExternalUrl('javascript:alert(1)')).toBe(false);
  });

  it('allows legitimate public internet URLs', () => {
    expect(isSafeExternalUrl('https://kinbosoft.com')).toBe(true);
    expect(isSafeExternalUrl('https://api.github.com/repos')).toBe(true);
    expect(isSafeExternalUrl('https://example.org/path?query=1')).toBe(true);
  });
});

describe('Schema Validations & Price Anti-Tampering', () => {
  it('IdeaSubmissionSchema validates complete valid RFP submissions', () => {
    const valid = {
      name: 'Dr. Ramesh Kumar',
      email: 'ramesh@hospital.org',
      phone: '+91 98400 12345',
      project_type: 'Healthcare Software',
      idea_title: 'OPD Queue Management System',
      idea_description: 'Automated patient routing across multispecialty departments in Chennai hospital.',
    };
    const res = IdeaSubmissionSchema.safeParse(valid);
    expect(res.success).toBe(true);
  });

  it('IdeaSubmissionSchema rejects missing or short inputs', () => {
    const invalid = {
      name: 'R',
      email: 'not-an-email',
      project_type: 'Web',
      idea_title: '',
      idea_description: 'Hi',
    };
    const res = IdeaSubmissionSchema.safeParse(invalid);
    expect(res.success).toBe(false);
  });

  it('ServiceLeadSchema validates direct brief submissions', () => {
    const valid = {
      form_type: 'Direct-to-Engineer Brief',
      name: 'Ananya Sharma',
      email: 'ananya@fintech.io',
      phone: '+91 99999 88888',
      organization: 'Fintech Corp',
      metadata: { budget: 'Standard ₹12,000' },
    };
    expect(ServiceLeadSchema.safeParse(valid).success).toBe(true);
  });

  it('RedirectSchema enforces valid FQDN and safe target URL', () => {
    const valid = {
      fqdn: 'client.kinbosoft.com',
      target_url: 'https://kinbosoft.com/works/client',
    };
    expect(RedirectSchema.safeParse(valid).success).toBe(true);

    const ssrfAttempt = {
      fqdn: 'evil.kinbosoft.com',
      target_url: 'http://169.254.169.254/latest/meta-data',
    };
    expect(RedirectSchema.safeParse(ssrfAttempt).success).toBe(false);
  });

  it('PaymentOrderSchema validates canonical catalog rates', () => {
    const validOrder = {
      amount: CANONICAL_SERVICES['Portfolio Basic'],
      currency: 'INR',
      service_name: 'Portfolio Basic',
    };
    expect(PaymentOrderSchema.safeParse(validOrder).success).toBe(true);
    expect(CANONICAL_SERVICES['Portfolio Basic']).toBe(7000);
    expect(CANONICAL_SERVICES['Industry E-Com + Flutter Combo']).toBe(91000);
  });
});

describe('Anti-CSRF Origin Validation (isAllowedOrigin)', () => {
  const dummyRequest = (headers: Record<string, string> = {}) =>
    new Request('https://kinbosoft.com/admin', {
      method: 'POST',
      headers: new Headers(headers),
    });
  const dummyUrl = new URL('https://kinbosoft.com/admin');

  it('allows local development origins (localhost, 127.0.0.1) without blocking', () => {
    const req = dummyRequest({ host: 'localhost:4321' });
    expect(isAllowedOrigin('http://localhost:4321', req, dummyUrl)).toBe(true);
    expect(isAllowedOrigin('http://127.0.0.1:4321', req, dummyUrl)).toBe(true);
  });

  it('allows Sec-Fetch-Site: same-origin', () => {
    const req = dummyRequest({ 'sec-fetch-site': 'same-origin' });
    expect(isAllowedOrigin('https://kinbosoft.com', req, dummyUrl)).toBe(true);
  });

  it('allows production domains and vercel previews', () => {
    const req = dummyRequest({ host: 'kinbosoft.com' });
    expect(isAllowedOrigin('https://kinbosoft.com', req, dummyUrl)).toBe(true);
    expect(isAllowedOrigin('https://www.kinbosoft.com', req, dummyUrl)).toBe(true);
    expect(isAllowedOrigin('https://preview-deploy.vercel.app', req, dummyUrl)).toBe(true);
  });

  it('blocks untrusted third-party origins (CSRF attack)', () => {
    const req = dummyRequest({ host: 'kinbosoft.com' });
    expect(isAllowedOrigin('https://malicious-attacker.com', req, dummyUrl)).toBe(false);
    expect(isAllowedOrigin('http://phishing-site.xyz', req, dummyUrl)).toBe(false);
  });
});
