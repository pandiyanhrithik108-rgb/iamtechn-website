export const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';
export const WEB3FORMS_ACCESS_KEY =
  import.meta.env.VITE_WEB3FORMS_ACCESS_KEY || '74099580-c441-47d8-ab6f-11ac638e8c0e';

export interface Web3FormsPayload {
  subject: string;
  formName: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  message?: string;
  fields?: Record<string, string | number | boolean | undefined>;
}

export interface Web3FormsResult {
  success: boolean;
  message: string;
}

export async function submitToWeb3Forms(
  payload: Web3FormsPayload
): Promise<Web3FormsResult> {
  const cleanEmail = payload.email?.trim();
  const body: Record<string, unknown> = {
    access_key: WEB3FORMS_ACCESS_KEY,
    subject: payload.subject,
    from_name: 'IAMTECHNI Website',
    form_source: payload.formName,
    name: payload.name.trim(),
    botcheck: false,
  };

  if (cleanEmail) {
    body.email = cleanEmail;
    body.replyto = cleanEmail;
  }
  if (payload.phone?.trim()) {
    body.phone = payload.phone.trim();
  }
  if (payload.company?.trim()) {
    body.company = payload.company.trim();
  }
  if (payload.message?.trim()) {
    body.message = payload.message.trim();
  }
  if (typeof window !== 'undefined') {
    body.page_url = window.location.href;
  }
  if (payload.fields) {
    for (const [key, val] of Object.entries(payload.fields)) {
      if (val !== undefined && val !== '') {
        body[key] = val;
      }
    }
  }

  const response = await fetch(WEB3FORMS_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(body),
  });

  const data = (await response.json().catch(() => null)) as
    | { success?: boolean; message?: string }
    | null;

  if (!response.ok || !data?.success) {
    throw new Error(
      data?.message || 'Unable to send your submission right now. Please try again or contact us directly.'
    );
  }

  return {
    success: true,
    message: data.message || 'Submission sent successfully.',
  };
}
