import crypto from 'crypto';
import { getAdminDb, MissingEnvVariableError } from './_lib/firebaseAdmin.js';
import { fetchFullCertificateViaFirestoreRest } from './_lib/firestoreRest.js';
import {
  parseRequestBody,
  type VercelRequestLike,
  type VercelResponseLike,
} from './_lib/http.js';
import { isEmailMailerConfigured, sendCertificateOtpEmail } from './_lib/mailer.js';
import {
  createStatelessOtpToken,
  OTP_EXPIRY_MS,
  resolveOtpSecret,
} from './_lib/otpToken.js';
import { checkRateLimit, getClientIp } from './_lib/rateLimit.js';

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const EMAIL_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const EMAIL_MAX_REQUESTS = 3;
const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
const IP_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const IP_MAX_REQUESTS = 10;
const NOT_REGISTERED_MESSAGE = 'This email is not registered for this certificate.';
const NO_EMAIL_ON_CERTIFICATE_MESSAGE = 'Contact IAMTECHNI to get your certificate';

function hashKey(prefix: string, raw: string): string {
  const digest = crypto.createHash('sha256').update(raw).digest('hex');
  return `${prefix}_${digest}`;
}

function collectCandidateEmailsFromRecord(record: Record<string, unknown>): string[] {
  return [record.email, record.studentEmail, record.recipientEmail]
    .map((v) => String(v ?? '').trim().toLowerCase())
    .filter((v) => v.length > 0);
}

export default async function handler(req: VercelRequestLike, res: VercelResponseLike) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({ error: 'Method Not Allowed. Use POST.' });
  }

  const parsed = parseRequestBody(req.body);
  if (!parsed.ok || typeof parsed.data !== 'object' || parsed.data === null) {
    return res.status(400).json({ error: 'Invalid request payload.' });
  }

  const body = parsed.data as Record<string, unknown>;
  const rawCertificateId = String(body.certificateId ?? '').trim();
  const certificateId = rawCertificateId.toUpperCase();
  const email = String(body.email ?? '')
    .trim()
    .toLowerCase();

  if (!certificateId) {
    return res.status(400).json({ error: 'Certificate ID is required.' });
  }

  if (!email || !EMAIL_REGEX.test(email) || email.length > 254) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const clientIp = getClientIp(req.headers) || req.socket?.remoteAddress || 'unknown';
  const otpSecret = resolveOtpSecret();

  try {
    const hasAdminSdk = Boolean(process.env.FIREBASE_SERVICE_ACCOUNT?.trim());

    if (hasAdminSdk) {
      const db = getAdminDb();

      // 1. Validate that the certificate exists and is valid
      let certSnap = await db.collection('certificates').doc(certificateId).get();
      if (!certSnap.exists && rawCertificateId !== certificateId && !/[/\\]/.test(rawCertificateId)) {
        certSnap = await db.collection('certificates').doc(rawCertificateId).get();
      }
      if (!certSnap.exists) {
        const byFieldSnap = await db
          .collection('certificates')
          .where('certificateId', '==', certificateId)
          .limit(1)
          .get();
        if (!byFieldSnap.empty) {
          certSnap = byFieldSnap.docs[0];
        }
      }
      if (!certSnap.exists) {
        return res.status(404).json({
          error: 'No certificate found with this number. Please check the number and try again.',
        });
      }

      const certData = (certSnap.data() ?? {}) as Record<string, unknown>;
      if (certData.isDeleted === true || Boolean(certData.deletedAt)) {
        return res.status(404).json({
          error: 'No certificate found with this number. Please check the number and try again.',
        });
      }
      if (String(certData.status ?? '').trim().toLowerCase() === 'revoked') {
        return res.status(400).json({
          error: 'This certificate has been revoked and is no longer valid.',
        });
      }

      // 2. Verify that the entered email matches ONLY the email saved on this certificate record
      const certSavedEmails = new Set<string>(collectCandidateEmailsFromRecord(certData));
      const canonicalCertId = String(certData.certificateId ?? certSnap.id)
        .trim()
        .toUpperCase();

      if (certSavedEmails.size === 0) {
        return res.status(400).json({ error: NO_EMAIL_ON_CERTIFICATE_MESSAGE });
      }

      if (!certSavedEmails.has(email)) {
        return res.status(403).json({ error: NOT_REGISTERED_MESSAGE });
      }

      if (!isEmailMailerConfigured()) {
        return res.status(503).json({
          error:
            'Email delivery is not configured on this server. Add GMAIL_USER and GMAIL_APP_PASSWORD in environment secrets to send verification codes.',
        });
      }

      // 3. Check and record rate limits & 60-second resend cooldown in Firestore collection "otpRateLimits"
      const now = Date.now();
      const emailLimitRef = db.collection('otpRateLimits').doc(hashKey('email', email));
      const ipLimitRef = db.collection('otpRateLimits').doc(hashKey('ip', clientIp));

      const rateCheck = await db.runTransaction(async (tx) => {
        const [emailDoc, ipDoc] = await Promise.all([
          tx.get(emailLimitRef),
          tx.get(ipLimitRef),
        ]);

        const emailTimestampsRaw = (emailDoc.data()?.timestamps ?? []) as unknown[];
        const recentEmailTimestamps = emailTimestampsRaw
          .map((t) => Number(t))
          .filter((t) => Number.isFinite(t) && now - t < EMAIL_WINDOW_MS);

        const lastEmailSentAt =
          recentEmailTimestamps.length > 0
            ? Math.max(...recentEmailTimestamps)
            : 0;
        if (lastEmailSentAt > 0 && now - lastEmailSentAt < RESEND_COOLDOWN_MS) {
          const waitSeconds = Math.max(
            1,
            Math.ceil((RESEND_COOLDOWN_MS - (now - lastEmailSentAt)) / 1000)
          );
          return {
            allowed: false as const,
            reason: `Please wait ${waitSeconds} seconds before requesting another verification code.`,
          };
        }

        if (recentEmailTimestamps.length >= EMAIL_MAX_REQUESTS) {
          return {
            allowed: false as const,
            reason:
              'Too many verification codes sent to this email. Please wait 15 minutes before requesting another code.',
          };
        }

        const ipTimestampsRaw = (ipDoc.data()?.timestamps ?? []) as unknown[];
        const recentIpTimestamps = ipTimestampsRaw
          .map((t) => Number(t))
          .filter((t) => Number.isFinite(t) && now - t < IP_WINDOW_MS);

        if (recentIpTimestamps.length >= IP_MAX_REQUESTS) {
          return {
            allowed: false as const,
            reason:
              'Too many verification code requests from your network. Please try again later.',
          };
        }

        tx.set(emailLimitRef, {
          type: 'email',
          timestamps: [...recentEmailTimestamps, now],
          updatedAt: now,
        });

        tx.set(ipLimitRef, {
          type: 'ip',
          timestamps: [...recentIpTimestamps, now],
          updatedAt: now,
        });

        return { allowed: true as const };
      });

      if (!rateCheck.allowed) {
        return res.status(429).json({ error: rateCheck.reason });
      }

      // 4. Generate 6-digit OTP and HMAC-SHA256 hash
      const otp = String(crypto.randomInt(100000, 1000000));
      const otpHash = crypto.createHmac('sha256', otpSecret).update(otp).digest('hex');

      // 5. Save otpRequest in Firestore collection "otpRequests"
      const otpRequestRef = await db.collection('otpRequests').add({
        certificateId: canonicalCertId,
        email,
        otpHash,
        expiresAt: now + OTP_EXPIRY_MS,
        attempts: 0,
        used: false,
        createdAt: now,
        ip: clientIp,
      });

      // 6. Send branded HTML email via SMTP
      await sendCertificateOtpEmail({
        to: email,
        certificateId: canonicalCertId,
        otp,
      });

      return res.status(200).json({ requestId: otpRequestRef.id });
    }

    // Fallback when FIREBASE_SERVICE_ACCOUNT is not configured: validate certificate via Firestore REST
    const certData = await fetchFullCertificateViaFirestoreRest(rawCertificateId);
    if (!certData) {
      return res.status(404).json({
        error: 'No certificate found with this number. Please check the number and try again.',
      });
    }

    if (certData.status === 'revoked') {
      return res.status(400).json({
        error: 'This certificate has been revoked and is no longer valid.',
      });
    }

    const registeredEmails = new Set<string>(certData.registeredEmails);
    if (registeredEmails.size === 0) {
      return res.status(400).json({ error: NO_EMAIL_ON_CERTIFICATE_MESSAGE });
    }

    if (!registeredEmails.has(email)) {
      return res.status(403).json({ error: NOT_REGISTERED_MESSAGE });
    }

    if (!isEmailMailerConfigured()) {
      return res.status(503).json({
        error:
          'Email delivery is not configured on this server. Add GMAIL_USER and GMAIL_APP_PASSWORD in environment secrets to send verification codes.',
      });
    }

    const resendCooldown = checkRateLimit(email, 'otp-cooldown', 1, RESEND_COOLDOWN_MS);
    if (!resendCooldown.allowed) {
      return res.status(429).json({
        error: `Please wait ${resendCooldown.retryAfterSeconds} seconds before requesting another verification code.`,
      });
    }

    const emailRate = checkRateLimit(email, 'otp-email', EMAIL_MAX_REQUESTS, EMAIL_WINDOW_MS);
    if (!emailRate.allowed) {
      return res.status(429).json({
        error:
          'Too many verification codes sent to this email. Please wait 15 minutes before requesting another code.',
      });
    }

    const ipRate = checkRateLimit(clientIp, 'otp-ip', IP_MAX_REQUESTS, IP_WINDOW_MS);
    if (!ipRate.allowed) {
      return res.status(429).json({
        error: 'Too many verification code requests from your network. Please try again later.',
      });
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const requestId = createStatelessOtpToken({
      certificateId: certData.certificateId,
      email,
      otp,
    });

    await sendCertificateOtpEmail({
      to: email,
      certificateId: certData.certificateId,
      otp,
    });

    return res.status(200).json({ requestId });
  } catch (err: unknown) {
    if (err instanceof MissingEnvVariableError) {
      return res.status(503).json({
        error:
          'Email delivery is not configured on this server. Add GMAIL_USER and GMAIL_APP_PASSWORD in environment secrets to send verification codes.',
      });
    }
    const mailErr = err as { code?: string; responseCode?: number };
    if (mailErr?.code === 'EAUTH' || mailErr?.responseCode === 535) {
      console.error('[certificate-otp-send] SMTP authentication failed:', mailErr);
      return res.status(503).json({
        error:
          'Email delivery credentials (GMAIL_USER or GMAIL_APP_PASSWORD) are invalid. Please verify your Gmail App Password configuration.',
      });
    }
    console.error('[certificate-otp-send] Error sending verification OTP:', err);
    return res.status(500).json({
      error: 'Could not send the verification code right now. Please try again.',
    });
  }
}
