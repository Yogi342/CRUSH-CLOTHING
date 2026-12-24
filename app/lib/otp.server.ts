/**
 * Atelier Real OTP Authentication & Transactional Email Service
 * Generates secure 6-digit one-time passcodes and dispatches real branded
 * HTML emails via Resend, Klaviyo, SendGrid, or Brevo API.
 */

export interface PendingOtpData {
  email: string;
  code: string;
  purpose: 'login' | 'signup' | 'reset';
  firstName?: string;
  lastName?: string;
  password?: string;
  acceptsMarketing?: boolean;
  expiresAt: number; // Unix timestamp in milliseconds
  sentAt: number;
  attempts: number;
}

export interface EmailDispatchResult {
  delivered: boolean;
  provider: 'resend' | 'klaviyo' | 'sendgrid' | 'brevo' | 'webhook' | 'none';
  message?: string;
  code?: string;
}

const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
const MAX_ATTEMPTS = 5;
const DEFAULT_KLAVIYO_LIST_ID = 'TyMJz9'; // Crush — Email Subscribers

/**
 * Resolve sanitized Klaviyo Private API key from Oxygen/Node environment
 */
export function getKlaviyoPrivateKey(env?: any): string {
  const raw =
    env?.KLAVIYO_PRIVATE_KEY ||
    (typeof process !== 'undefined' ? process.env?.KLAVIYO_PRIVATE_KEY : null) ||
    '';
  return typeof raw === 'string'
    ? raw.replace(/^["'\s]+|["'\s]+$/g, '').trim()
    : '';
}

/**
 * Generate a cryptographically secure 6-digit numeric OTP (100000 - 999999)
 */
function generateOtpCode(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const array = new Uint32Array(1);
    crypto.getRandomValues(array);
    const num = (array[0] % 900000) + 100000;
    return num.toString();
  }
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Create a new PendingOtpData session object
 */
export function createPendingOtp(
  purpose: 'login' | 'signup' | 'reset',
  email: string,
  extraData?: {
    firstName?: string;
    lastName?: string;
    password?: string;
    acceptsMarketing?: boolean;
  },
): PendingOtpData {
  const code = generateOtpCode();
  const now = Date.now();

  return {
    email: email.toLowerCase().trim(),
    code,
    purpose,
    firstName: extraData?.firstName,
    lastName: extraData?.lastName,
    password: extraData?.password,
    acceptsMarketing: extraData?.acceptsMarketing,
    expiresAt: now + OTP_EXPIRY_MS,
    sentAt: now,
    attempts: 0,
  };
}

/**
 * Verify an input code against the pending OTP record
 */
export function verifyOtpCode(
  pending: PendingOtpData | null | undefined,
  inputCode: string,
): {valid: boolean; error?: string; remainingAttempts?: number} {
  if (!pending) {
    return {valid: false, error: 'No verification session found. Please request a new security code.'};
  }

  if (Date.now() > pending.expiresAt) {
    return {valid: false, error: 'Security passcode has expired. Please request a new code.'};
  }

  if (pending.attempts >= MAX_ATTEMPTS) {
    return {valid: false, error: 'Maximum verification attempts exceeded. Please request a fresh code.'};
  }

  const sanitizedInput = inputCode.replace(/\D/g, '').trim();

  if (sanitizedInput.length !== 6) {
    return {valid: false, error: 'Please enter all 6 digits of your security passcode.'};
  }

  if (sanitizedInput !== pending.code) {
    pending.attempts += 1;
    const remaining = MAX_ATTEMPTS - pending.attempts;
    return {
      valid: false,
      error: remaining > 0
        ? `Incorrect verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`
        : 'Maximum verification attempts exceeded. Please request a fresh code.',
      remainingAttempts: remaining,
    };
  }

  return {valid: true};
}

/**
 * Generate luxury branded HTML email body
 */
function generateLuxuryOtpEmailHtml(code: string, purpose: 'login' | 'signup' | 'reset', firstName?: string): string {
  const greeting = firstName ? `Hello ${firstName},` : 'Valued Client,';
  const actionText =
    purpose === 'signup'
      ? 'complete your CRUSH Atelier registration'
      : purpose === 'reset'
      ? 'verify your identity and reset your CRUSH password'
      : 'sign in to your CRUSH Client Portal';

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your CRUSH Atelier Passcode</title>
</head>
<body style="margin: 0; padding: 0; background-color: #FAF9F6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #FAF9F6; padding: 48px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 520px; background-color: #ffffff; border: 1px solid #EAE8E2; border-radius: 20px; padding: 44px 36px; text-align: center; box-shadow: 0 4px 24px rgba(0,0,0,0.04);">
          <!-- Header -->
          <tr>
            <td align="center" style="padding-bottom: 28px;">
              <span style="font-size: 11px; letter-spacing: 0.32em; text-transform: uppercase; color: #888888; font-weight: 600; display: block; margin-bottom: 12px;">CRUSH ATELIER · NEW YORK</span>
              <h1 style="font-family: Georgia, serif; font-size: 28px; font-weight: normal; color: #111111; margin: 0; letter-spacing: -0.02em;">Security Verification</h1>
            </td>
          </tr>

          <!-- Message -->
          <tr>
            <td align="center" style="padding-bottom: 28px; color: #4B5563; font-size: 14px; line-height: 1.65;">
              <p style="margin: 0 0 12px 0; font-weight: 600; color: #111111;">${greeting}</p>
              <p style="margin: 0;">Please use the single-use 6-digit passcode below to ${actionText}:</p>
            </td>
          </tr>

          <!-- OTP Code Box -->
          <tr>
            <td align="center" style="padding-bottom: 32px;">
              <div style="background-color: #111827; color: #ffffff; font-family: 'SF Mono', Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace; font-size: 36px; font-weight: 700; letter-spacing: 0.28em; padding: 20px 36px; border-radius: 14px; display: inline-block; box-shadow: 0 4px 14px rgba(0,0,0,0.15);">
                ${code}
              </div>
            </td>
          </tr>

          <!-- Security Notice -->
          <tr>
            <td align="center" style="border-top: 1px solid #F0EFEA; padding-top: 24px; color: #9CA3AF; font-size: 12px; line-height: 1.6;">
              <p style="margin: 0 0 6px 0;">This passcode is valid for <strong>10 minutes</strong>. For your security, never disclose this code to anyone.</p>
              <p style="margin: 0;">If you did not initiate this request, you can safely disregard this message.</p>
            </td>
          </tr>

          <!-- Footer Monogram -->
          <tr>
            <td align="center" style="padding-top: 28px; color: #111827; font-size: 10px; font-weight: 700; letter-spacing: 0.24em; text-transform: uppercase;">
              CRUSH CLOTHING · HAUTE CONTEMPORAINE
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

/**
 * Dispatch real OTP email notification via Resend, Klaviyo, SendGrid, Brevo, or Webhook
 */
export async function sendOtpEmailNotification(
  otpData: PendingOtpData,
  env?: any,
): Promise<EmailDispatchResult> {
  const {email, code, purpose, firstName} = otpData;
  const subject = `${code} is your CRUSH Atelier security passcode`;
  const htmlContent = generateLuxuryOtpEmailHtml(code, purpose, firstName);

  // Always log to server terminal for instant inspection
  console.warn(`[CRUSH Real OTP Dispatch] ${email} (${purpose}) -> Code: ${code}`);

  // 1. RESEND API (https://resend.com) - Gold standard for React & Hydrogen
  const resendApiKey = env?.RESEND_API_KEY || (typeof process !== 'undefined' ? process.env?.RESEND_API_KEY : null);
  if (resendApiKey) {
    try {
      const fromAddress = env?.RESEND_FROM_EMAIL || 'CRUSH Atelier <onboarding@resend.dev>';
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [email],
          subject,
          html: htmlContent,
        }),
      });

      if (res.ok) {
        return {
          delivered: true,
          provider: 'resend',
          message: 'Security code dispatched to your email inbox via Resend.',
        };
      }
      const errJson = await res.json().catch(() => ({}));
      console.warn('Resend API dispatch notice:', errJson);
    } catch (err: any) {
      console.warn('Resend API dispatch error:', err?.message || err);
    }
  }

  // 2. KLAVIYO EVENTS API (https://a.klaviyo.com)
  const klaviyoKey = getKlaviyoPrivateKey(env);
  if (klaviyoKey) {
    try {
      const uniqueEventId =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

      const res = await fetch('https://a.klaviyo.com/api/events/', {
        method: 'POST',
        headers: {
          'Authorization': `Klaviyo-API-Key ${klaviyoKey}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'revision': '2024-02-15',
        },
        body: JSON.stringify({
          data: {
            type: 'event',
            attributes: {
              unique_id: uniqueEventId,
              time: new Date().toISOString(),
              metric: {
                data: {
                  type: 'metric',
                  attributes: {
                    name: 'CRUSH_OTP_VERIFICATION',
                  },
                },
              },
              properties: {
                otp_code: code,
                purpose,
                first_name: firstName || 'Valued Client',
                timestamp: new Date().toISOString(),
              },
              profile: {
                data: {
                  type: 'profile',
                  attributes: {
                    email,
                    ...(firstName ? {first_name: firstName} : {}),
                  },
                },
              },
            },
          },
        }),
      });

      if (res.ok) {
        return {
          delivered: true,
          provider: 'klaviyo',
          message: 'Security code dispatched via Klaviyo transactional workflow.',
        };
      } else {
        const errText = await res.text().catch(() => '');
        console.warn(`Klaviyo event dispatch returned status ${res.status}:`, errText);
      }
    } catch (err: any) {
      console.warn('Klaviyo event dispatch notice:', err?.message || err);
    }
  }

  // 3. SENDGRID API (https://sendgrid.com)
  const sendgridKey = env?.SENDGRID_API_KEY || (typeof process !== 'undefined' ? process.env?.SENDGRID_API_KEY : null);
  if (sendgridKey) {
    try {
      const fromAddress = env?.SENDGRID_FROM_EMAIL || 'security@crush-clothing.com';
      const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${sendgridKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personalizations: [{to: [{email}]}],
          from: {email: fromAddress, name: 'CRUSH Atelier'},
          subject,
          content: [{type: 'text/html', value: htmlContent}],
        }),
      });

      if (res.ok) {
        return {
          delivered: true,
          provider: 'sendgrid',
          message: 'Security code dispatched via SendGrid.',
        };
      }
    } catch (err: any) {
      console.warn('SendGrid dispatch notice:', err?.message || err);
    }
  }

  // 4. BREVO (SENDINBLUE) API (https://brevo.com)
  const brevoKey = env?.BREVO_API_KEY || (typeof process !== 'undefined' ? process.env?.BREVO_API_KEY : null);
  if (brevoKey) {
    try {
      const fromAddress = env?.BREVO_FROM_EMAIL || 'security@crush-clothing.com';
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': brevoKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: {name: 'CRUSH Atelier', email: fromAddress},
          to: [{email}],
          subject,
          htmlContent,
        }),
      });

      if (res.ok) {
        return {
          delivered: true,
          provider: 'brevo',
          message: 'Security code dispatched via Brevo.',
        };
      }
    } catch (err: any) {
      console.warn('Brevo dispatch notice:', err?.message || err);
    }
  }

  // 5. GENERIC TRANSACTIONAL WEBHOOK (Zapier, Make, n8n, Cloudflare Worker)
  const webhookUrl = env?.OTP_EMAIL_WEBHOOK || (typeof process !== 'undefined' ? process.env?.OTP_EMAIL_WEBHOOK : null);
  if (webhookUrl) {
    try {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          to: email,
          code,
          purpose,
          firstName,
          subject,
          html: htmlContent,
        }),
      });
      if (res.ok) {
        return {
          delivered: true,
          provider: 'webhook',
          message: 'Security code dispatched via webhook gateway.',
        };
      }
    } catch (err: any) {
      console.warn('Email webhook dispatch notice:', err?.message || err);
    }
  }

  return {
    delivered: false,
    provider: 'none',
    code,
    message:
      'No email provider API key (RESEND_API_KEY or KLAVIYO_PRIVATE_KEY) found in .env. Live email could not be dispatched to inbox.',
  };
}

/**
 * Sync customer profile to Klaviyo and optionally subscribe to the Email Subscribers list
 */
export async function syncKlaviyoProfile(
  options: {
    email: string;
    firstName?: string;
    lastName?: string;
    subscribe?: boolean;
    source?: string;
  },
  env?: any,
): Promise<{synced: boolean; subscribed: boolean; error?: string}> {
  const klaviyoKey = getKlaviyoPrivateKey(env);
  if (!klaviyoKey) {
    return {synced: false, subscribed: false, error: 'KLAVIYO_PRIVATE_KEY not configured'};
  }

  const email = options.email.toLowerCase().trim();
  const listId =
    env?.KLAVIYO_LIST_ID ||
    (typeof process !== 'undefined' ? process.env?.KLAVIYO_LIST_ID : null) ||
    DEFAULT_KLAVIYO_LIST_ID;

  let synced = false;
  let subscribed = false;

  try {
    const profileRes = await fetch('https://a.klaviyo.com/api/profile-import/', {
      method: 'POST',
      headers: {
        'Authorization': `Klaviyo-API-Key ${klaviyoKey}`,
        'Content-Type': 'application/vnd.api+json',
        'Accept': 'application/vnd.api+json',
        'revision': '2024-02-15',
      },
      body: JSON.stringify({
        data: {
          type: 'profile',
          attributes: {
            email,
            ...(options.firstName ? {first_name: options.firstName} : {}),
            ...(options.lastName ? {last_name: options.lastName} : {}),
          },
        },
      }),
    });
    synced = profileRes.ok;
  } catch (err: any) {
    console.warn('Klaviyo profile sync notice:', err?.message || err);
  }

  if (options.subscribe && listId) {
    try {
      const subRes = await fetch(
        'https://a.klaviyo.com/api/profile-subscription-bulk-create-jobs/',
        {
          method: 'POST',
          headers: {
            'Authorization': `Klaviyo-API-Key ${klaviyoKey}`,
            'Content-Type': 'application/vnd.api+json',
            'Accept': 'application/vnd.api+json',
            'revision': '2024-02-15',
          },
          body: JSON.stringify({
            data: {
              type: 'profile-subscription-bulk-create-job',
              attributes: {
                custom_source: options.source || 'CRUSH Hydrogen Storefront',
                profiles: {
                  data: [
                    {
                      type: 'profile',
                      attributes: {
                        email,
                        subscriptions: {
                          email: {
                            marketing: {
                              consent: 'SUBSCRIBED',
                            },
                          },
                        },
                      },
                    },
                  ],
                },
              },
              relationships: {
                list: {
                  data: {
                    type: 'list',
                    id: listId,
                  },
                },
              },
            },
          }),
        },
      );
      subscribed = subRes.ok;
      if (!subRes.ok) {
        const errText = await subRes.text().catch(() => '');
        console.warn(`Klaviyo list subscribe status ${subRes.status}:`, errText);
      }
    } catch (err: any) {
      console.warn('Klaviyo list subscribe notice:', err?.message || err);
    }
  }

  return {synced, subscribed};
}

/**
 * Look up existing customer first/last name from Klaviyo by email
 */
export async function lookupKlaviyoProfileByEmail(
  email: string,
  env?: any,
): Promise<{firstName?: string; lastName?: string} | null> {
  const klaviyoKey = getKlaviyoPrivateKey(env);
  if (!klaviyoKey) return null;

  const cleanEmail = email.toLowerCase().trim();
  try {
    const filter = encodeURIComponent(`equals(email,"${cleanEmail}")`);
    const res = await fetch(`https://a.klaviyo.com/api/profiles/?filter=${filter}`, {
      headers: {
        'Authorization': `Klaviyo-API-Key ${klaviyoKey}`,
        'Accept': 'application/vnd.api+json',
        'revision': '2024-02-15',
      },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as any;
    const attrs = json?.data?.[0]?.attributes;
    if (!attrs) return null;
    return {
      firstName: attrs.first_name || undefined,
      lastName: attrs.last_name || undefined,
    };
  } catch {
    return null;
  }
}

/**
 * Hash a password with a per-user random salt using Web Crypto SHA-256
 */
export async function hashPassword(password: string, existingSalt?: string): Promise<string> {
  const salt =
    existingSalt ||
    (typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 18));

  const data = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  return `${salt}$${hex}`;
}

/**
 * Verify a candidate password against a salted SHA-256 hash
 */
export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (!storedHash || !storedHash.includes('$')) return false;
  const [salt] = storedHash.split('$');
  const candidate = await hashPassword(password, salt);
  return candidate === storedHash;
}

/**
 * Dispatch a custom metric + profile event to Klaviyo using KLAVIYO_PRIVATE_KEY.
 * Returns true if Klaviyo accepted the event (HTTP 2xx), false otherwise.
 */
export async function trackKlaviyoCustomEvent(
  eventName: string,
  details: {
    email: string;
    firstName?: string;
    lastName?: string;
    properties?: Record<string, unknown>;
  },
  env?: any,
): Promise<boolean> {
  const klaviyoKey = getKlaviyoPrivateKey(env);
  const email = details.email.toLowerCase().trim();
  if (!klaviyoKey || !email) return false;

  const uniqueId =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  try {
    const res = await fetch('https://a.klaviyo.com/api/events/', {
      method: 'POST',
      headers: {
        'Authorization': `Klaviyo-API-Key ${klaviyoKey}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'revision': '2024-02-15',
      },
      body: JSON.stringify({
        data: {
          type: 'event',
          attributes: {
            unique_id: uniqueId,
            time: new Date().toISOString(),
            metric: {
              data: {
                type: 'metric',
                attributes: {
                  name: eventName,
                },
              },
            },
            properties: {
              ...(details.properties || {}),
              timestamp: new Date().toISOString(),
            },
            profile: {
              data: {
                type: 'profile',
                attributes: {
                  email,
                  ...(details.firstName ? {first_name: details.firstName} : {}),
                  ...(details.lastName ? {last_name: details.lastName} : {}),
                },
              },
            },
          },
        },
      }),
    });
    return res.ok;
  } catch (err: any) {
    console.warn(`Klaviyo ${eventName} tracking notice:`, err?.message || err);
    return false;
  }
}

/**
 * Track customer registration, login, and password reset activity in Klaviyo
 * so store owners have a full audit log under Klaviyo -> Analytics -> Metrics & Profiles.
 */
export async function trackKlaviyoAuthEvent(
  eventName: 'CRUSH_CUSTOMER_REGISTERED' | 'CRUSH_CUSTOMER_LOGIN' | 'CRUSH_PASSWORD_RESET',
  details: {
    email: string;
    firstName?: string;
    lastName?: string;
    method?: 'otp' | 'password';
    acceptsMarketing?: boolean;
  },
  env?: any,
): Promise<void> {
  await trackKlaviyoCustomEvent(
    eventName,
    {
      email: details.email,
      firstName: details.firstName,
      lastName: details.lastName,
      properties: {
        ...(details.method ? {login_method: details.method} : {}),
        ...(typeof details.acceptsMarketing === 'boolean'
          ? {accepts_marketing: details.acceptsMarketing}
          : {}),
      },
    },
    env,
  );
}
