import { getAdminDb, MissingEnvVariableError } from './_lib/firebaseAdmin.js';
import { type VercelRequestLike, type VercelResponseLike } from './_lib/http.js';
import { checkRateLimit, getClientIp } from './_lib/rateLimit.js';

const DEFAULT_FIREBASE_PROJECT_ID = 'iamtechni-website';

function normalizeCertType(raw: unknown): 'course_completion' | 'professional' | 'student' {
  const val = String(raw ?? '').trim().toLowerCase();
  if (val === 'course_completion' || val === 'course') return 'course_completion';
  if (val === 'professional' || val === 'professional_internship') return 'professional';
  return 'student';
}

function normalizeCertStatus(raw: unknown): 'valid' | 'revoked' {
  return String(raw ?? '').trim().toLowerCase() === 'revoked' ? 'revoked' : 'valid';
}

function normalizeIssueDate(raw: unknown): string {
  if (!raw) return '';
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (/^\d{4}-\d{2}-\d{2}T/.test(trimmed)) {
      return trimmed.slice(0, 10);
    }
    return trimmed;
  }
  if (typeof (raw as { toDate?: () => Date }).toDate === 'function') {
    const d = (raw as { toDate: () => Date }).toDate();
    if (!Number.isNaN(d.getTime())) {
      return d.toISOString().slice(0, 10);
    }
  }
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return raw.toISOString().slice(0, 10);
  }
  return String(raw).trim();
}

function readRestField(field?: Record<string, unknown>): string {
  if (!field) return '';
  if (typeof field.stringValue === 'string') return field.stringValue;
  if (typeof field.booleanValue === 'boolean') return String(field.booleanValue);
  if (typeof field.timestampValue === 'string') return field.timestampValue;
  if (typeof field.integerValue === 'string' || typeof field.integerValue === 'number') {
    return String(field.integerValue);
  }
  if (typeof field.doubleValue === 'number') return String(field.doubleValue);
  return '';
}

function extractRawCertificateIdFromRequest(req: VercelRequestLike): string {
  const fromQuery = req.query?.id;
  if (typeof fromQuery === 'string') {
    return fromQuery.trim();
  }
  if (Array.isArray(fromQuery) && typeof fromQuery[0] === 'string') {
    return fromQuery[0].trim();
  }
  if (typeof req.url === 'string') {
    try {
      const parsedUrl = new URL(req.url, 'http://localhost');
      return (parsedUrl.searchParams.get('id') ?? '').trim();
    } catch {
      return '';
    }
  }
  return '';
}

async function fetchCertificateViaFirestoreRest(
  projectId: string,
  docId: string
): Promise<Record<string, unknown> | null> {
  if (!docId || /[/\\]/.test(docId)) {
    return null;
  }
  const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/(default)/documents/certificates/${encodeURIComponent(docId)}`;

  const resp = await fetch(endpoint, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (resp.status === 404) {
    return null;
  }

  if (!resp.ok) {
    throw new Error(`Firestore REST responded with HTTP ${resp.status}`);
  }

  const json = (await resp.json()) as {
    fields?: Record<string, Record<string, unknown>>;
  };
  if (!json || !json.fields) {
    return null;
  }

  const f = json.fields;
  if (String(readRestField(f.isDeleted)).toLowerCase() === 'true') return null;
  const savedEmail = (
    readRestField(f.email) ||
    readRestField(f.studentEmail) ||
    readRestField(f.recipientEmail)
  ).trim();

  return {
    certificateId: readRestField(f.certificateId) || docId,
    status: readRestField(f.status),
    fullName: readRestField(f.fullName),
    type: readRestField(f.type),
    course: readRestField(f.course),
    issueDate: readRestField(f.issueDate),
    hasEmail: savedEmail.length > 0,
  };
}

export default async function handler(req: VercelRequestLike, res: VercelResponseLike) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, OPTIONS');
    return res.status(405).json({ error: 'Method Not Allowed. Use GET.' });
  }

  const clientIp = getClientIp(req.headers) || req.socket?.remoteAddress || 'unknown';
  const rate = checkRateLimit(clientIp, 'certificate-status', 30, 60_000);
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSeconds));
    return res.status(429).json({
      error: `Too many verification checks. Please wait ${rate.retryAfterSeconds} seconds before trying again.`,
    });
  }

  const rawCertificateId = extractRawCertificateIdFromRequest(req);
  const certificateId = rawCertificateId.toUpperCase();
  if (!certificateId) {
    return res.status(400).json({ error: 'Certificate ID is required.' });
  }

  try {
    if (process.env.FIREBASE_SERVICE_ACCOUNT?.trim()) {
      const db = getAdminDb();
      let docSnap = await db.collection('certificates').doc(certificateId).get();
      if (!docSnap.exists && rawCertificateId !== certificateId && !/[/\\]/.test(rawCertificateId)) {
        docSnap = await db.collection('certificates').doc(rawCertificateId).get();
      }
      if (!docSnap.exists) {
        const byFieldSnap = await db
          .collection('certificates')
          .where('certificateId', '==', certificateId)
          .limit(1)
          .get();
        if (!byFieldSnap.empty) {
          docSnap = byFieldSnap.docs[0];
        }
      }

      if (!docSnap.exists) {
        return res.status(200).json({ found: false });
      }

      const d = (docSnap.data() ?? {}) as Record<string, unknown>;
      if (d.isDeleted === true) return res.status(200).json({ found: false });
      const savedEmail = String(d.email ?? d.studentEmail ?? d.recipientEmail ?? '').trim();
      return res.status(200).json({
        found: true,
        certificateId: String(d.certificateId ?? docSnap.id).trim().toUpperCase(),
        status: normalizeCertStatus(d.status),
        fullName: String(d.fullName ?? ''),
        type: normalizeCertType(d.type),
        course: String(d.course ?? ''),
        issueDate: normalizeIssueDate(d.issueDate),
        hasEmail: savedEmail.length > 0,
      });
    }

    const projectId =
      process.env.VITE_FIREBASE_PROJECT_ID?.trim() || DEFAULT_FIREBASE_PROJECT_ID;

    let docData = await fetchCertificateViaFirestoreRest(projectId, certificateId);
    if (!docData && rawCertificateId !== certificateId) {
      docData = await fetchCertificateViaFirestoreRest(projectId, rawCertificateId);
    }

    if (!docData) {
      return res.status(200).json({ found: false });
    }

    return res.status(200).json({
      found: true,
      certificateId: String(docData.certificateId || certificateId).trim().toUpperCase(),
      status: normalizeCertStatus(docData.status),
      fullName: String(docData.fullName ?? ''),
      type: normalizeCertType(docData.type),
      course: String(docData.course ?? ''),
      issueDate: normalizeIssueDate(docData.issueDate),
      hasEmail: Boolean(docData.hasEmail),
    });
  } catch (err: unknown) {
    if (err instanceof MissingEnvVariableError) {
      return res.status(500).json({ error: 'Could not verify the certificate at this moment. Please try again.' });
    }
    console.error('[certificate-status] Error checking certificate status:', err);
    return res.status(500).json({
      error: 'Could not verify the certificate at this moment. Please try again.',
    });
  }
}
