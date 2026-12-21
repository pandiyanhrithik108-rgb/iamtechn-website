import crypto from 'crypto';

export const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
export const OTP_MAX_ATTEMPTS = 3;

const TOKEN_PREFIX = 'stateless.';

interface StatelessOtpPayload {
  jti: string;
  certificateId: string;
  email: string;
  otpHash: string;
  expiresAt: number;
}

interface TokenRuntimeState {
  attempts: number;
  used: boolean;
  expiresAt: number;
}

const tokenStateStore = new Map<string, TokenRuntimeState>();
let lastPruneMs = 0;

function pruneExpiredTokenState(now: number): void {
  if (now - lastPruneMs < 60_000) return;
  lastPruneMs = now;
  for (const [jti, state] of tokenStateStore.entries()) {
    if (now > state.expiresAt + 60_000) {
      tokenStateStore.delete(jti);
    }
  }
}

export function resolveOtpSecret(): string {
  const configured = process.env.OTP_SECRET?.trim();
  if (configured) {
    return configured;
  }
  const seedMaterial =
    process.env.GMAIL_APP_PASSWORD?.trim() ||
    process.env.SMTP_PASS?.trim() ||
    process.env.GMAIL_USER?.trim() ||
    'iamtechni-certificate-otp-fallback';
  return crypto
    .createHmac('sha256', 'iamtechni-otp-secret-v1')
    .update(seedMaterial)
    .digest('hex');
}

function safeCompareHex(hexA: string, hexB: string): boolean {
  try {
    const bufA = Buffer.from(hexA, 'hex');
    const bufB = Buffer.from(hexB, 'hex');
    if (bufA.length === 0 || bufA.length !== bufB.length) {
      return false;
    }
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

function signPayload(payloadB64: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payloadB64).digest('hex');
}

export function createStatelessOtpToken(params: {
  certificateId: string;
  email: string;
  otp: string;
}): string {
  const now = Date.now();
  pruneExpiredTokenState(now);

  const secret = resolveOtpSecret();
  const jti = crypto.randomBytes(16).toString('hex');
  const expiresAt = now + OTP_EXPIRY_MS;
  const otpHash = crypto
    .createHmac('sha256', secret)
    .update(`${jti}:${params.otp}`)
    .digest('hex');

  const payload: StatelessOtpPayload = {
    jti,
    certificateId: params.certificateId.trim().toUpperCase(),
    email: params.email.trim().toLowerCase(),
    otpHash,
    expiresAt,
  };

  tokenStateStore.set(jti, {
    attempts: 0,
    used: false,
    expiresAt,
  });

  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = signPayload(payloadB64, secret);
  return `${TOKEN_PREFIX}${payloadB64}.${sig}`;
}

export function isStatelessOtpToken(requestId: string): boolean {
  return requestId.startsWith(TOKEN_PREFIX);
}

export type VerifyStatelessOtpResult =
  | {
      ok: true;
      certificateId: string;
      email: string;
    }
  | {
      ok: false;
      statusCode: 400 | 429;
      error: string;
    };

export function verifyStatelessOtpToken(
  requestId: string,
  otp: string
): VerifyStatelessOtpResult {
  const now = Date.now();
  pruneExpiredTokenState(now);

  if (!requestId.startsWith(TOKEN_PREFIX)) {
    return {
      ok: false,
      statusCode: 400,
      error: 'This code has expired. Please request a new one.',
    };
  }

  const body = requestId.slice(TOKEN_PREFIX.length);
  const dotIdx = body.indexOf('.');
  if (dotIdx <= 0) {
    return {
      ok: false,
      statusCode: 400,
      error: 'This code has expired. Please request a new one.',
    };
  }

  const payloadB64 = body.slice(0, dotIdx);
  const sig = body.slice(dotIdx + 1);
  const secret = resolveOtpSecret();
  const expectedSig = signPayload(payloadB64, secret);

  if (!safeCompareHex(sig, expectedSig)) {
    return {
      ok: false,
      statusCode: 400,
      error: 'This code has expired. Please request a new one.',
    };
  }

  let payload: StatelessOtpPayload;
  try {
    payload = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as StatelessOtpPayload;
  } catch {
    return {
      ok: false,
      statusCode: 400,
      error: 'This code has expired. Please request a new one.',
    };
  }

  if (
    !payload ||
    typeof payload.jti !== 'string' ||
    typeof payload.certificateId !== 'string' ||
    typeof payload.email !== 'string' ||
    typeof payload.otpHash !== 'string' ||
    typeof payload.expiresAt !== 'number'
  ) {
    return {
      ok: false,
      statusCode: 400,
      error: 'This code has expired. Please request a new one.',
    };
  }

  if (now > payload.expiresAt) {
    return {
      ok: false,
      statusCode: 400,
      error: 'This code has expired. Please request a new one.',
    };
  }

  let state = tokenStateStore.get(payload.jti);
  if (!state) {
    state = {
      attempts: 0,
      used: false,
      expiresAt: payload.expiresAt,
    };
    tokenStateStore.set(payload.jti, state);
  }

  if (state.used) {
    return {
      ok: false,
      statusCode: 400,
      error: 'This code has expired. Please request a new one.',
    };
  }

  if (state.attempts >= OTP_MAX_ATTEMPTS) {
    return {
      ok: false,
      statusCode: 429,
      error: 'Too many attempts. Please request a new code.',
    };
  }

  const expectedOtpHash = crypto
    .createHmac('sha256', secret)
    .update(`${payload.jti}:${otp}`)
    .digest('hex');

  if (!safeCompareHex(expectedOtpHash, payload.otpHash)) {
    state.attempts += 1;
    if (state.attempts >= OTP_MAX_ATTEMPTS) {
      return {
        ok: false,
        statusCode: 429,
        error: 'Too many attempts. Please request a new code.',
      };
    }
    const remaining = OTP_MAX_ATTEMPTS - state.attempts;
    return {
      ok: false,
      statusCode: 400,
      error: `Incorrect code. ${remaining} attempts left.`,
    };
  }

  state.used = true;
  return {
    ok: true,
    certificateId: payload.certificateId,
    email: payload.email,
  };
}
