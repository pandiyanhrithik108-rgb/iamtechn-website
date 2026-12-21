export const DEFAULT_FIREBASE_PROJECT_ID = 'iamtechni-website';

export interface FirestoreRestCertificate {
  certificateId: string;
  status: 'valid' | 'revoked';
  fullName: string;
  type: 'course_completion' | 'professional' | 'student';
  course: string;
  durationMonths: number;
  durationDays: number;
  startDate: string;
  endDate: string;
  issueDate: string;
  college: string;
  keyAreas: string[];
  logo: 'aws' | 'custom' | 'none';
  customLogoUrl: string;
  applicationId: string;
  registeredEmails: string[];
}

function readRestString(field?: Record<string, unknown>): string {
  if (!field) return '';
  if (typeof field.stringValue === 'string') return field.stringValue;
  if (typeof field.timestampValue === 'string') return field.timestampValue;
  if (typeof field.integerValue === 'string' || typeof field.integerValue === 'number') {
    return String(field.integerValue);
  }
  if (typeof field.doubleValue === 'number') return String(field.doubleValue);
  return '';
}

function readRestNumber(field?: Record<string, unknown>, fallback = 0): number {
  if (!field) return fallback;
  if (typeof field.integerValue === 'string' || typeof field.integerValue === 'number') {
    const n = Number(field.integerValue);
    return Number.isFinite(n) ? n : fallback;
  }
  if (typeof field.doubleValue === 'number' && Number.isFinite(field.doubleValue)) {
    return field.doubleValue;
  }
  if (typeof field.stringValue === 'string') {
    const n = Number(field.stringValue);
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
}

function readRestStringArray(field?: Record<string, unknown>): string[] {
  const arrayValue = field?.arrayValue as { values?: Array<Record<string, unknown>> } | undefined;
  if (!arrayValue || !Array.isArray(arrayValue.values)) {
    return [];
  }
  return arrayValue.values
    .map((item) => readRestString(item))
    .filter((item) => item.length > 0)
    .slice(0, 12);
}

function normalizeCertType(raw: string): 'course_completion' | 'professional' | 'student' {
  const val = raw.trim().toLowerCase();
  if (val === 'course_completion' || val === 'course') return 'course_completion';
  if (val === 'professional' || val === 'professional_internship') return 'professional';
  return 'student';
}

function normalizeIssueDate(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^\d{4}-\d{2}-\d{2}T/.test(trimmed)) {
    return trimmed.slice(0, 10);
  }
  return trimmed;
}

async function fetchDocById(
  projectId: string,
  docId: string
): Promise<FirestoreRestCertificate | null> {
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
  if (f.isDeleted?.booleanValue === true || Boolean(readRestString(f.deletedAt))) {
    return null;
  }

  const certType = normalizeCertType(readRestString(f.type));
  const rawLogo = readRestString(f.logo).trim().toLowerCase();
  const logo: 'aws' | 'custom' | 'none' =
    rawLogo === 'aws' ? 'aws' : rawLogo === 'custom' ? 'custom' : 'none';
  const rawStatus = readRestString(f.status).trim().toLowerCase();

  const candidateEmails = [
    readRestString(f.email),
    readRestString(f.studentEmail),
    readRestString(f.recipientEmail),
  ]
    .map((val) => val.trim().toLowerCase())
    .filter((val) => val.length > 0);

  return {
    certificateId: (readRestString(f.certificateId) || docId).trim().toUpperCase(),
    status: rawStatus === 'revoked' ? 'revoked' : 'valid',
    fullName: readRestString(f.fullName),
    type: certType,
    course: readRestString(f.course),
    durationMonths:
      certType === 'course_completion' ? 0 : readRestNumber(f.durationMonths, 1),
    durationDays:
      certType === 'course_completion' ? 0 : readRestNumber(f.durationDays, 0),
    startDate: readRestString(f.startDate),
    endDate: readRestString(f.endDate),
    issueDate: normalizeIssueDate(readRestString(f.issueDate)),
    college: readRestString(f.college),
    keyAreas: readRestStringArray(f.keyAreas),
    logo,
    customLogoUrl: readRestString(f.customLogoUrl),
    applicationId: readRestString(f.applicationId).trim(),
    registeredEmails: Array.from(new Set(candidateEmails)),
  };
}

export async function fetchFullCertificateViaFirestoreRest(
  rawId: string,
  projectId: string = process.env.VITE_FIREBASE_PROJECT_ID?.trim() || DEFAULT_FIREBASE_PROJECT_ID
): Promise<FirestoreRestCertificate | null> {
  const rawTrimmed = rawId.trim();
  const upperId = rawTrimmed.toUpperCase();
  if (!upperId) return null;

  let docData = await fetchDocById(projectId, upperId);
  if (!docData && rawTrimmed !== upperId) {
    docData = await fetchDocById(projectId, rawTrimmed);
  }
  return docData;
}
