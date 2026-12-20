import {
  data as remixData,
  Form,
  NavLink,
  Outlet,
  useLoaderData,
  Link,
  useSearchParams,
  redirect,
  useActionData,
  useNavigation,
  useRevalidator,
} from 'react-router';
import {useState, useEffect} from 'react';
import type {Route} from './+types/account';
import {CUSTOMER_DETAILS_QUERY} from '~/graphql/customer-account/CustomerDetailsQuery';
import {
  CUSTOMER_ACCESS_TOKEN_CREATE_MUTATION,
  CUSTOMER_STOREFRONT_DETAILS_QUERY,
} from '~/graphql/storefront/CustomerMutations';
import {validateSameOrigin, sanitizeString} from '~/lib/security.server';
import {OtpVerificationCard} from '~/components/OtpVerificationCard';
import {
  createPendingOtp,
  verifyOtpCode,
  sendOtpEmailNotification,
  getKlaviyoPrivateKey,
  syncKlaviyoProfile,
  lookupKlaviyoProfileByEmail,
  hashPassword,
  verifyPassword,
  trackKlaviyoAuthEvent,
  type PendingOtpData,
} from '~/lib/otp.server';

type VaultRecord = {
  firstName: string;
  lastName: string;
  passwordHash: string;
  acceptsMarketing?: boolean;
};

type VerifiedResetData = {
  email: string;
  verifiedAt: number;
};

const RESET_SESSION_TTL_MS = 15 * 60 * 1000;

function readAuthVault(session: any): Record<string, VaultRecord> {
  const raw = session.get('authVault');
  return raw && typeof raw === 'object' ? {...raw} : {};
}

function writeAuthVault(session: any, vault: Record<string, VaultRecord>) {
  // Keep cookie compact (latest 5 accounts on this browser)
  const entries = Object.entries(vault).slice(-5);
  session.set('authVault', Object.fromEntries(entries));
}

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, private, max-age=0',
  Pragma: 'no-cache',
  Expires: '0',
};

export const meta: Route.MetaFunction = () => {
  return [
    {title: 'CRUSH CLOTHING | Client Account'},
    {name: 'robots', content: 'noindex, nofollow'},
  ];
};

export function headers() {
  return NO_STORE_HEADERS;
}

export function shouldRevalidate() {
  return true;
}

function hasConfiguredEmailProvider(env?: any): boolean {
  const proc = typeof process !== 'undefined' ? process.env : undefined;
  return Boolean(
    env?.RESEND_API_KEY ||
    proc?.RESEND_API_KEY ||
    getKlaviyoPrivateKey(env) ||
    env?.SENDGRID_API_KEY ||
    proc?.SENDGRID_API_KEY ||
    env?.BREVO_API_KEY ||
    proc?.BREVO_API_KEY ||
    env?.OTP_EMAIL_WEBHOOK ||
    proc?.OTP_EMAIL_WEBHOOK,
  );
}

export type SafePendingOtp = {
  email: string;
  purpose: 'signup' | 'login' | 'reset';
  firstName?: string;
  sentAt: number;
  devPasscode?: string | null;
  deliveryNotice?: string | null;
};

export type AccountActionData = {
  error?: string | null;
  success?: string | null;
  tab?: 'login' | 'signup';
  loginMethod?: 'otp' | 'password' | 'forgot';
  pendingOtp?: SafePendingOtp | null;
  verifiedResetEmail?: string | null;
};

export async function action({request, context}: Route.ActionArgs) {
  validateSameOrigin(request);
  const formData = await request.formData();
  const intent = formData.get('intent');

  // Handle Footer Newsletter Subscription to Klaviyo
  if (intent === 'newsletter_subscribe') {
    const rawEmail = formData.get('email')?.toString() || '';
    const email = sanitizeString(rawEmail, 100).toLowerCase().trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email || !emailRegex.test(email)) {
      return remixData(
        {error: 'Please provide a valid email address.'},
        {status: 400},
      );
    }

    const klaviyoResult = await syncKlaviyoProfile(
      {email, subscribe: true, source: 'CRUSH Footer Inner Circle'},
      context.env,
    );

    if (!klaviyoResult.synced && !klaviyoResult.subscribed) {
      return remixData(
        {error: 'Subscription service is temporarily unavailable. Please try again shortly.'},
        {status: 500},
      );
    }

    return remixData({success: 'Welcome to the CRUSH Inner Circle.'});
  }

  // Handle Sign Out (stay strictly on website, never redirect to shopify.com)
  if (intent === 'logout') {
    context.session.unset('isDemoClient');
    context.session.unset('customUser');
    context.session.unset('pendingOtp');
    context.session.unset('verifiedReset');
    const cookie = await context.session.commit();
    return redirect('/account?tab=login', {
      headers: {
        'Set-Cookie': cookie,
      },
    });
  }

  // Handle Cancel / Dismiss OTP or Reset Flow
  if (intent === 'cancel_otp') {
    context.session.unset('pendingOtp');
    context.session.unset('verifiedReset');
    const cookie = await context.session.commit();
    return remixData(
      {tab: 'login' as const, pendingOtp: null, verifiedResetEmail: null},
      {
        headers: {
          'Set-Cookie': cookie,
        },
      },
    );
  }

  // Handle Resend OTP Code
  if (intent === 'resend_otp') {
    const pendingOtp = context.session.get('pendingOtp') as PendingOtpData | undefined;
    if (!pendingOtp) {
      return remixData(
        {error: 'No active verification session. Please enter your email again.', tab: 'login' as const},
        {status: 400},
      );
    }

    const freshOtp = createPendingOtp(pendingOtp.purpose, pendingOtp.email, {
      firstName: pendingOtp.firstName,
      lastName: pendingOtp.lastName,
      password: pendingOtp.password,
      acceptsMarketing: pendingOtp.acceptsMarketing,
    });

    const delivery = await sendOtpEmailNotification(freshOtp, context.env);
    context.session.set('pendingOtp', freshOtp);
    const cookie = await context.session.commit();

    return remixData(
      {
        success: delivery.delivered
          ? `A fresh 6-digit security code has been dispatched to ${pendingOtp.email}.`
          : `Fresh 6-digit passcode generated.`,
        pendingOtp: {
          email: freshOtp.email,
          purpose: freshOtp.purpose,
          firstName: freshOtp.firstName,
          sentAt: freshOtp.sentAt,
          devPasscode: delivery.delivered ? null : freshOtp.code,
          deliveryNotice: delivery.delivered ? null : delivery.message,
        },
        tab: freshOtp.purpose === 'signup' ? ('signup' as const) : ('login' as const),
      },
      {
        headers: {
          'Set-Cookie': cookie,
        },
      },
    );
  }

  // ==========================================================================
  // OTP FLOW 1: SEND SIGNUP OTP
  // ==========================================================================
  if (intent === 'send_signup_otp' || intent === 'signup') {
    const firstName = sanitizeString(formData.get('firstName')?.toString() || '', 50).trim();
    const lastName = sanitizeString(formData.get('lastName')?.toString() || '', 50).trim();
    const rawEmail = formData.get('email')?.toString() || '';
    const password = formData.get('password')?.toString() || '';
    const confirmPassword = formData.get('confirmPassword')?.toString() || '';
    const email = sanitizeString(rawEmail, 100).toLowerCase().trim();
    const acceptsMarketing = formData.get('newsletter') === 'on';

    if (!firstName || firstName.length < 2) {
      return remixData(
        {error: 'First name must be at least 2 characters.', tab: 'signup' as const},
        {status: 400},
      );
    }

    if (!lastName || lastName.length < 1) {
      return remixData(
        {error: 'Please provide your last name.', tab: 'signup' as const},
        {status: 400},
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      return remixData(
        {error: 'Please enter a valid email address.', tab: 'signup' as const},
        {status: 400},
      );
    }

    if (!password || password.length < 8) {
      return remixData(
        {error: 'Password must be at least 8 characters long.', tab: 'signup' as const},
        {status: 400},
      );
    }

    if (password !== confirmPassword) {
      return remixData(
        {error: 'Passwords do not match. Please verify.', tab: 'signup' as const},
        {status: 400},
      );
    }

    // Generate secure 6-digit OTP and store pending registration state in session
    const otpData = createPendingOtp('signup', email, {
      firstName,
      lastName,
      password,
      acceptsMarketing,
    });

    const delivery = await sendOtpEmailNotification(otpData, context.env);
    context.session.set('pendingOtp', otpData);
    const cookie = await context.session.commit();

    return remixData(
      {
        success: delivery.delivered
          ? `A 6-digit verification code has been dispatched to ${email}.`
          : `Verification session created for ${email}.`,
        pendingOtp: {
          email: otpData.email,
          purpose: 'signup' as const,
          firstName: otpData.firstName,
          sentAt: otpData.sentAt,
          devPasscode: delivery.delivered ? null : otpData.code,
          deliveryNotice: delivery.delivered ? null : delivery.message,
        },
        tab: 'signup' as const,
      },
      {
        headers: {
          'Set-Cookie': cookie,
        },
      },
    );
  }

  // ==========================================================================
  // OTP FLOW 2: VERIFY SIGNUP OTP & ACTIVATE ACCOUNT
  // ==========================================================================
  if (intent === 'verify_signup_otp') {
    const pendingOtp = context.session.get('pendingOtp') as PendingOtpData | undefined;
    const otpCode = formData.get('otpCode')?.toString() || '';

    const verification = verifyOtpCode(pendingOtp, otpCode);
    if (!verification.valid) {
      if (pendingOtp) {
        context.session.set('pendingOtp', pendingOtp);
      }
      const cookie = await context.session.commit();
      const hasEmailProvider = hasConfiguredEmailProvider(context.env);
      return remixData(
        {
          error: verification.error,
          pendingOtp: pendingOtp
            ? {
                email: pendingOtp.email,
                purpose: 'signup' as const,
                firstName: pendingOtp.firstName,
                sentAt: pendingOtp.sentAt,
                devPasscode: hasEmailProvider ? null : pendingOtp.code,
              }
            : null,
          tab: 'signup' as const,
        },
        {
          status: 400,
          headers: {
            'Set-Cookie': cookie,
          },
        },
      );
    }

    // OTP is valid! Save account locally + sync to Klaviyo (no Shopify activation email/redirect)
    const {firstName, lastName, email, password, acceptsMarketing} = pendingOtp!;
    const vault = readAuthVault(context.session);
    const passwordHash = await hashPassword(password || 'CrushAtelier2026!');

    vault[email] = {
      firstName: firstName || 'Valued',
      lastName: lastName || 'Client',
      passwordHash,
      acceptsMarketing: Boolean(acceptsMarketing),
    };
    writeAuthVault(context.session, vault);

    await syncKlaviyoProfile(
      {
        email,
        firstName,
        lastName,
        subscribe: Boolean(acceptsMarketing),
        source: 'CRUSH Atelier Account Signup',
      },
      context.env,
    ).catch(() => {});

    await trackKlaviyoAuthEvent(
      'CRUSH_CUSTOMER_REGISTERED',
      {
        email,
        firstName,
        lastName,
        acceptsMarketing: Boolean(acceptsMarketing),
      },
      context.env,
    );

    const customUser = {
      firstName: firstName || 'Valued',
      lastName: lastName || 'Client',
      email,
      displayName: `${firstName || 'Valued'} ${lastName || 'Client'}`.trim(),
      acceptsMarketing: Boolean(acceptsMarketing),
    };

    context.session.set('customUser', customUser);
    context.session.set('isDemoClient', true);
    context.session.unset('pendingOtp');
    const cookie = await context.session.commit();

    return redirect('/account/orders?registered=1', {
      headers: {
        'Set-Cookie': cookie,
      },
    });
  }

  // ==========================================================================
  // OTP FLOW 3: SEND LOGIN OTP (PASSWORDLESS)
  // ==========================================================================
  if (intent === 'send_login_otp') {
    const rawEmail = formData.get('email')?.toString() || '';
    const email = sanitizeString(rawEmail, 100).toLowerCase().trim();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      return remixData(
        {error: 'Please enter a valid email address.', tab: 'login' as const},
        {status: 400},
      );
    }

    const otpData = createPendingOtp('login', email);
    const delivery = await sendOtpEmailNotification(otpData, context.env);
    context.session.set('pendingOtp', otpData);
    const cookie = await context.session.commit();

    return remixData(
      {
        success: delivery.delivered
          ? `A 6-digit security code has been sent to ${email}.`
          : `Security code generated for ${email}.`,
        pendingOtp: {
          email: otpData.email,
          purpose: 'login' as const,
          sentAt: otpData.sentAt,
          devPasscode: delivery.delivered ? null : otpData.code,
          deliveryNotice: delivery.delivered ? null : delivery.message,
        },
        tab: 'login' as const,
      },
      {
        headers: {
          'Set-Cookie': cookie,
        },
      },
    );
  }

  // ==========================================================================
  // OTP FLOW 4: VERIFY LOGIN OTP
  // ==========================================================================
  if (intent === 'verify_login_otp') {
    const pendingOtp = context.session.get('pendingOtp') as PendingOtpData | undefined;
    const otpCode = formData.get('otpCode')?.toString() || '';

    const verification = verifyOtpCode(pendingOtp, otpCode);
    if (!verification.valid) {
      if (pendingOtp) {
        context.session.set('pendingOtp', pendingOtp);
      }
      const cookie = await context.session.commit();
      const hasEmailProvider = hasConfiguredEmailProvider(context.env);
      return remixData(
        {
          error: verification.error,
          pendingOtp: pendingOtp
            ? {
                email: pendingOtp.email,
                purpose: 'login' as const,
                sentAt: pendingOtp.sentAt,
                devPasscode: hasEmailProvider ? null : pendingOtp.code,
              }
            : null,
          tab: 'login' as const,
        },
        {
          status: 400,
          headers: {
            'Set-Cookie': cookie,
          },
        },
      );
    }

    const email = pendingOtp!.email;
    const vault = readAuthVault(context.session);
    const saved = vault[email];
    const klaviyoProfile = saved
      ? null
      : await lookupKlaviyoProfileByEmail(email, context.env).catch(() => null);

    const emailPrefix = email.split('@')[0];
    const derivedFirstName =
      saved?.firstName ||
      klaviyoProfile?.firstName ||
      emailPrefix.charAt(0).toUpperCase() + emailPrefix.slice(1);
    const derivedLastName = saved?.lastName || klaviyoProfile?.lastName || 'Client';

    const customUser = {
      firstName: derivedFirstName,
      lastName: derivedLastName,
      email,
      displayName: `${derivedFirstName} ${derivedLastName}`.trim(),
    };

    context.session.set('customUser', customUser);
    context.session.set('isDemoClient', true);
    context.session.unset('pendingOtp');
    const cookie = await context.session.commit();

    await trackKlaviyoAuthEvent(
      'CRUSH_CUSTOMER_LOGIN',
      {
        email,
        firstName: derivedFirstName,
        lastName: derivedLastName,
        method: 'otp',
      },
      context.env,
    );

    return redirect('/account/orders?registered=1', {
      headers: {
        'Set-Cookie': cookie,
      },
    });
  }

  // ==========================================================================
  // TRADITIONAL PASSWORD LOGIN (WEBSITE VAULT + STOREFRONT FALLBACK)
  // ==========================================================================
  if (intent === 'login') {
    const rawEmail = formData.get('email')?.toString() || '';
    const rawPassword = formData.get('password')?.toString() || '';
    const email = sanitizeString(rawEmail, 100).toLowerCase().trim();
    const password = rawPassword.trim();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      return remixData(
        {error: 'Please enter a valid email address.', tab: 'login' as const, loginMethod: 'password' as const},
        {status: 400},
      );
    }

    if (!password || password.length < 6) {
      return remixData(
        {error: 'Password must be at least 6 characters.', tab: 'login' as const, loginMethod: 'password' as const},
        {status: 400},
      );
    }

    // 1. Check website credential vault (created via Signup or Password Reset)
    const vault = readAuthVault(context.session);
    const vaultUser = vault[email];
    if (vaultUser) {
      const validPassword = await verifyPassword(password, vaultUser.passwordHash);
      if (!validPassword) {
        return remixData(
          {
            error: 'Incorrect password. Please try again or click Forgot password? to reset via email OTP.',
            tab: 'login' as const,
            loginMethod: 'password' as const,
          },
          {status: 400},
        );
      }

      const customUser = {
        firstName: vaultUser.firstName,
        lastName: vaultUser.lastName,
        email,
        displayName: `${vaultUser.firstName} ${vaultUser.lastName}`.trim(),
        acceptsMarketing: Boolean(vaultUser.acceptsMarketing),
      };
      context.session.set('customUser', customUser);
      context.session.set('isDemoClient', true);
      context.session.unset('pendingOtp');
      const cookie = await context.session.commit();

      await trackKlaviyoAuthEvent(
        'CRUSH_CUSTOMER_LOGIN',
        {
          email,
          firstName: vaultUser.firstName,
          lastName: vaultUser.lastName,
          method: 'password',
        },
        context.env,
      );

      return redirect('/account/orders', {
        headers: {'Set-Cookie': cookie},
      });
    }

    // 2. Fallback to Shopify Storefront API if user has a legacy password account
    try {
      const tokenResult = await context.storefront.mutate(
        CUSTOMER_ACCESS_TOKEN_CREATE_MUTATION,
        {
          variables: {
            input: {email, password},
          },
        },
      );

      const token =
        tokenResult?.customerAccessTokenCreate?.customerAccessToken?.accessToken;

      if (token) {
        let liveCustomer = null;
        try {
          const details = await context.storefront.query(
            CUSTOMER_STOREFRONT_DETAILS_QUERY,
            {variables: {customerAccessToken: token}},
          );
          liveCustomer = details?.customer;
        } catch {
          // ignore
        }

        const emailPrefix = email.split('@')[0];
        const derivedFirstName =
          emailPrefix.charAt(0).toUpperCase() + emailPrefix.slice(1);

        const customUser = {
          id: liveCustomer?.id,
          firstName: liveCustomer?.firstName || derivedFirstName,
          lastName: liveCustomer?.lastName || 'Client',
          email: liveCustomer?.email || email,
          displayName:
            liveCustomer?.displayName ||
            `${liveCustomer?.firstName || derivedFirstName} ${liveCustomer?.lastName || ''}`.trim(),
          defaultAddress: liveCustomer?.defaultAddress,
          addresses: liveCustomer?.addresses,
          orders: liveCustomer?.orders,
          accessToken: token,
        };

        context.session.set('customUser', customUser);
        context.session.set('isDemoClient', true);
        context.session.unset('pendingOtp');
        const cookie = await context.session.commit();

        await trackKlaviyoAuthEvent(
          'CRUSH_CUSTOMER_LOGIN',
          {
            email: customUser.email,
            firstName: customUser.firstName,
            lastName: customUser.lastName,
            method: 'password',
          },
          context.env,
        );

        return redirect('/account/orders', {
          headers: {'Set-Cookie': cookie},
        });
      }
    } catch (storefrontErr: any) {
      console.warn('Storefront login notice:', storefrontErr?.message || storefrontErr);
    }

    return remixData(
      {
        error: 'Unrecognized email or password. Try signing in with a 1-time code or reset your password below.',
        tab: 'login' as const,
        loginMethod: 'password' as const,
      },
      {status: 400},
    );
  }

  // ==========================================================================
  // FORGOT PASSWORD STEP 1: SEND 6-DIGIT RESET OTP VIA KLAVIYO
  // ==========================================================================
  if (intent === 'send_reset_otp' || intent === 'recover') {
    const rawEmail = formData.get('email')?.toString() || '';
    const email = sanitizeString(rawEmail, 100).toLowerCase().trim();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      return remixData(
        {
          error: 'Please enter a valid email address.',
          tab: 'login' as const,
          loginMethod: 'forgot' as const,
        },
        {status: 400},
      );
    }

    const vault = readAuthVault(context.session);
    const profile =
      vault[email] ||
      (await lookupKlaviyoProfileByEmail(email, context.env).catch(() => null));

    const otpData = createPendingOtp('reset', email, {
      firstName: profile?.firstName,
      lastName: profile?.lastName,
    });
    const delivery = await sendOtpEmailNotification(otpData, context.env);
    context.session.set('pendingOtp', otpData);
    context.session.unset('verifiedReset');
    const cookie = await context.session.commit();

    return remixData(
      {
        success: delivery.delivered
          ? `A 6-digit password reset code has been sent to ${email}.`
          : `Password reset code generated for ${email}.`,
        pendingOtp: {
          email: otpData.email,
          purpose: 'reset' as const,
          firstName: otpData.firstName,
          sentAt: otpData.sentAt,
          devPasscode: delivery.delivered ? null : otpData.code,
          deliveryNotice: delivery.delivered ? null : delivery.message,
        },
        tab: 'login' as const,
        loginMethod: 'forgot' as const,
      },
      {
        headers: {'Set-Cookie': cookie},
      },
    );
  }

  // ==========================================================================
  // FORGOT PASSWORD STEP 2: VERIFY RESET OTP & UNLOCK NEW PASSWORD FORM
  // ==========================================================================
  if (intent === 'verify_reset_otp') {
    const pendingOtp = context.session.get('pendingOtp') as PendingOtpData | undefined;
    const otpCode = formData.get('otpCode')?.toString() || '';

    const verification = verifyOtpCode(pendingOtp, otpCode);
    if (!verification.valid) {
      if (pendingOtp) {
        context.session.set('pendingOtp', pendingOtp);
      }
      const cookie = await context.session.commit();
      const hasEmailProvider = hasConfiguredEmailProvider(context.env);
      return remixData(
        {
          error: verification.error,
          pendingOtp: pendingOtp
            ? {
                email: pendingOtp.email,
                purpose: 'reset' as const,
                firstName: pendingOtp.firstName,
                sentAt: pendingOtp.sentAt,
                devPasscode: hasEmailProvider ? null : pendingOtp.code,
              }
            : null,
          tab: 'login' as const,
          loginMethod: 'forgot' as const,
        },
        {
          status: 400,
          headers: {'Set-Cookie': cookie},
        },
      );
    }

    const email = pendingOtp!.email;
    context.session.unset('pendingOtp');
    context.session.set('verifiedReset', {
      email,
      verifiedAt: Date.now(),
    } satisfies VerifiedResetData);
    const cookie = await context.session.commit();

    return remixData(
      {
        success: 'Email verified. Enter your new password below.',
        pendingOtp: null,
        verifiedResetEmail: email,
        tab: 'login' as const,
      },
      {
        headers: {'Set-Cookie': cookie},
      },
    );
  }

  // ==========================================================================
  // FORGOT PASSWORD STEP 3: SAVE NEW PASSWORD & SIGN IN
  // ==========================================================================
  if (intent === 'complete_password_reset') {
    const verifiedReset = context.session.get('verifiedReset') as VerifiedResetData | undefined;
    if (
      !verifiedReset ||
      Date.now() - verifiedReset.verifiedAt > RESET_SESSION_TTL_MS
    ) {
      context.session.unset('verifiedReset');
      const cookie = await context.session.commit();
      return remixData(
        {
          error: 'Your verification session expired. Please request a new reset OTP.',
          verifiedResetEmail: null,
          tab: 'login' as const,
          loginMethod: 'forgot' as const,
        },
        {status: 400, headers: {'Set-Cookie': cookie}},
      );
    }

    const password = formData.get('password')?.toString() || '';
    const confirmPassword = formData.get('confirmPassword')?.toString() || '';

    if (!password || password.length < 8) {
      return remixData(
        {
          error: 'New password must be at least 8 characters long.',
          verifiedResetEmail: verifiedReset.email,
          tab: 'login' as const,
        },
        {status: 400},
      );
    }

    if (password !== confirmPassword) {
      return remixData(
        {
          error: 'Passwords do not match. Please verify.',
          verifiedResetEmail: verifiedReset.email,
          tab: 'login' as const,
        },
        {status: 400},
      );
    }

    const email = verifiedReset.email;
    const vault = readAuthVault(context.session);
    const existing = vault[email];
    const klaviyoProfile = existing
      ? null
      : await lookupKlaviyoProfileByEmail(email, context.env).catch(() => null);

    const emailPrefix = email.split('@')[0];
    const firstName =
      existing?.firstName ||
      klaviyoProfile?.firstName ||
      emailPrefix.charAt(0).toUpperCase() + emailPrefix.slice(1);
    const lastName = existing?.lastName || klaviyoProfile?.lastName || 'Client';
    const passwordHash = await hashPassword(password);

    vault[email] = {
      firstName,
      lastName,
      passwordHash,
      acceptsMarketing: existing?.acceptsMarketing,
    };
    writeAuthVault(context.session, vault);
    context.session.unset('verifiedReset');
    context.session.unset('pendingOtp');

    await trackKlaviyoAuthEvent(
      'CRUSH_PASSWORD_RESET',
      {email, firstName, lastName},
      context.env,
    );

    const cookie = await context.session.commit();
    return redirect('/account?tab=login&reset=success', {
      headers: {'Set-Cookie': cookie},
    });
  }

  return null;
}

export async function loader({context}: Route.LoaderArgs) {
  const {customerAccount, session} = context;
  const customUser = session.get('customUser') as any;
  const isDemo = Boolean(session.get('isDemoClient') || customUser);

  // Check for any pending OTP or verified Password Reset session state
  const pendingOtp = session.get('pendingOtp') as PendingOtpData | undefined;
  const hasEmailProvider = hasConfiguredEmailProvider(context.env);
  const safePendingOtp: SafePendingOtp | null =
    pendingOtp && pendingOtp.expiresAt > Date.now()
      ? {
          email: pendingOtp.email,
          purpose: pendingOtp.purpose,
          firstName: pendingOtp.firstName,
          sentAt: pendingOtp.sentAt,
          devPasscode: hasEmailProvider ? null : pendingOtp.code,
        }
      : null;

  const verifiedReset = session.get('verifiedReset') as VerifiedResetData | undefined;
  const verifiedResetEmail =
    verifiedReset && Date.now() - verifiedReset.verifiedAt <= RESET_SESSION_TTL_MS
      ? verifiedReset.email
      : null;

  if (isDemo && customUser) {
    const client = {
      id: customUser.id || 'gid://shopify/Customer/atelier-client',
      firstName: customUser.firstName || 'Valued',
      lastName: customUser.lastName || 'Client',
      displayName:
        customUser.displayName ||
        `${customUser.firstName || 'Valued'} ${customUser.lastName || 'Client'}`.trim(),
      emailAddress: {
        emailAddress: customUser.email || '',
      },
      phoneNumber: {
        phoneNumber: customUser.phone || '',
      },
      defaultAddress: customUser.defaultAddress || null,
      addresses: customUser.addresses || {nodes: []},
    };
    return remixData(
      {
        customer: client as any,
        isDemo: true,
        pendingOtp: safePendingOtp,
        verifiedResetEmail,
      },
      {headers: NO_STORE_HEADERS},
    );
  }

  try {
    const isLoggedIn = await customerAccount.isLoggedIn().catch(() => false);
    if (!isLoggedIn) {
      return remixData(
        {customer: null, isDemo: false, pendingOtp: safePendingOtp, verifiedResetEmail},
        {headers: NO_STORE_HEADERS},
      );
    }

    const {data, errors} = await customerAccount.query(CUSTOMER_DETAILS_QUERY, {
      variables: {
        language: customerAccount.i18n.language,
      },
    });

    if (errors?.length || !data?.customer) {
      return remixData(
        {customer: null, isDemo: false, pendingOtp: safePendingOtp, verifiedResetEmail},
        {headers: NO_STORE_HEADERS},
      );
    }

    return remixData(
      {customer: data.customer, isDemo: false, pendingOtp: safePendingOtp, verifiedResetEmail},
      {headers: NO_STORE_HEADERS},
    );
  } catch {
    return remixData(
      {customer: null, isDemo: false, pendingOtp: safePendingOtp, verifiedResetEmail},
      {headers: NO_STORE_HEADERS},
    );
  }
}

export default function AccountLayout() {
  const {
    customer,
    isDemo,
    pendingOtp: loaderPendingOtp,
    verifiedResetEmail: loaderVerifiedResetEmail,
  } = useLoaderData<typeof loader>();
  const [searchParams, setSearchParams] = useSearchParams();
  const actionData = useActionData<AccountActionData>();
  const navigation = useNavigation();
  const revalidator = useRevalidator();

  // Security: force revalidation if browser restores /account from Back/Forward cache
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        void revalidator.revalidate();
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, [revalidator]);

  const resetCompleted = searchParams.get('reset') === 'success';

  // Tab State: default from searchParams (?tab=signup vs ?tab=login) or actionData
  const initialTab =
    actionData?.tab ||
    (searchParams.get('tab') === 'signup' ? 'signup' : 'login');
  const [activeTab, setActiveTab] = useState<'login' | 'signup'>(initialTab);

  // Method State for Login: OTP (passwordless), Password, or Forgot Password
  const [loginMethod, setLoginMethod] = useState<'otp' | 'password' | 'forgot'>(
    actionData?.loginMethod || (resetCompleted ? 'password' : 'otp'),
  );

  // Cancelled OTP / Reset state for immediate local dismissal
  const [cancelledOtp, setCancelledOtp] = useState(false);

  // Active Pending OTP & Verified Reset Email
  const activePendingOtp = cancelledOtp
    ? null
    : actionData?.pendingOtp !== undefined
    ? actionData.pendingOtp
    : loaderPendingOtp;

  const activeResetEmail = cancelledOtp
    ? null
    : actionData?.verifiedResetEmail !== undefined
    ? actionData.verifiedResetEmail
    : loaderVerifiedResetEmail;

  // Sync tab state when URL search params change
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'signup' || tabParam === 'login') {
      setActiveTab(tabParam);
    }
    if (searchParams.get('reset') === 'success') {
      setLoginMethod('password');
    }
  }, [searchParams]);

  // Reset local cancellation state if new OTP or reset step arrives
  useEffect(() => {
    if (actionData?.pendingOtp || actionData?.verifiedResetEmail) {
      setCancelledOtp(false);
    }
    if (actionData?.loginMethod) {
      setLoginMethod(actionData.loginMethod);
    }
  }, [actionData?.pendingOtp, actionData?.verifiedResetEmail, actionData?.loginMethod]);

  // Password visibility states
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Password strength logic for Sign Up & Password Reset
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('');
  const [resetPassword, setResetPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');

  // Klaviyo automatic on-site profile identification
  useEffect(() => {
    if (typeof window !== 'undefined' && customer) {
      const email =
        (customer as any)?.emailAddress?.emailAddress ||
        (customer as any)?.email;
      if (email && (window as any)._learnq) {
        try {
          (window as any)._learnq.push([
            'identify',
            {
              $email: email,
              $first_name: customer.firstName || '',
              $last_name: customer.lastName || '',
            },
          ]);
        } catch {
          // non-blocking
        }
      }
    }
  }, [customer]);

  const getPasswordStrength = (pwd: string) => {
    if (!pwd) return {score: 0, label: 'Not entered', color: 'bg-neutral-200'};
    let score = 0;
    if (pwd.length >= 8) score += 1;
    if (pwd.length >= 12) score += 1;
    if (/[A-Z]/.test(pwd)) score += 1;
    if (/[0-9]/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;

    if (score <= 1) return {score: 1, label: 'Weak (min. 8 characters)', color: 'bg-rose-500'};
    if (score <= 3) return {score: 2, label: 'Moderate', color: 'bg-amber-500'};
    return {score: 3, label: 'Atelier Strong', color: 'bg-emerald-600'};
  };

  const strength = getPasswordStrength(signupPassword);
  const resetStrength = getPasswordStrength(resetPassword);
  const isSubmitting = navigation.state === 'submitting';

  const switchTab = (tab: 'login' | 'signup') => {
    setActiveTab(tab);
    setCancelledOtp(true);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('tab', tab);
        return next;
      },
      {replace: true},
    );
  };

  if (!customer) {
    return (
      <div className="min-h-[75vh] bg-[var(--color-ivory)] py-12 sm:py-16 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
        {/* Exact White Atelier Card matching luxury aesthetic */}
        <div className="max-w-md w-full border border-[var(--color-stone)] bg-white/95 p-7 sm:p-9 shadow-xs text-center rounded-2xl transition-all">
          <div className="flex justify-center mb-5">
            <img
              src="/images/crush-logo.png"
              alt="CRUSH CLOTHING"
              className="h-9 sm:h-11 w-auto object-contain"
            />
          </div>

          {/* ACTIVE OTP VERIFICATION OR RESET PASSWORD VIEW */}
          {activePendingOtp ? (
            <OtpVerificationCard
              email={activePendingOtp.email}
              purpose={activePendingOtp.purpose}
              firstName={activePendingOtp.firstName}
              devPasscode={activePendingOtp.devPasscode}
              deliveryNotice={activePendingOtp.deliveryNotice}
              isSubmitting={isSubmitting}
              errorMessage={actionData?.error}
              successMessage={actionData?.success}
              onCancel={() => setCancelledOtp(true)}
            />
          ) : activeResetEmail ? (
            /* FORGOT PASSWORD STEP 3: SET NEW PASSWORD AFTER OTP VERIFIED */
            <div className="space-y-5 text-left animate-fadeIn">
              <div className="text-center space-y-2">
                <p className="font-display text-[10px] font-bold tracking-[0.28em] uppercase text-neutral-400 m-0">
                  Identity Verified
                </p>
                <h1 className="font-display font-semibold text-2xl tracking-wider uppercase text-[var(--color-ink)] m-0">
                  Reset Password
                </h1>
                <p className="font-body text-xs text-neutral-600 m-0">
                  Create a new password for <strong className="text-neutral-900">{activeResetEmail}</strong>
                </p>
              </div>

              {actionData?.error && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-body flex items-start gap-2.5">
                  <span className="font-bold text-sm leading-none mt-0.5 text-rose-600">⚠️</span>
                  <span className="font-medium leading-relaxed">{actionData.error}</span>
                </div>
              )}

              <Form method="POST" action="/account" className="space-y-4">
                <input type="hidden" name="intent" value="complete_password_reset" />

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="reset-password"
                      className="block font-display text-[10px] font-bold uppercase tracking-widest text-neutral-600"
                    >
                      New Password
                    </label>
                    <span className={`text-[10px] font-display uppercase tracking-wider font-semibold ${
                      resetStrength.score === 1 ? 'text-rose-600' : resetStrength.score === 2 ? 'text-amber-600' : 'text-emerald-700'
                    }`}>
                      {resetStrength.label}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="reset-password"
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      required
                      minLength={8}
                      value={resetPassword}
                      onChange={(e) => setResetPassword(e.target.value)}
                      autoComplete="new-password"
                      placeholder="Minimum 8 characters"
                      className="w-full px-4 py-3 pr-11 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-body text-sm placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 p-1 cursor-pointer bg-transparent border-0"
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reset-confirm-password"
                    className="block font-display text-[10px] font-bold uppercase tracking-widest text-neutral-600 mb-1.5"
                  >
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <input
                      id="reset-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      name="confirmPassword"
                      required
                      minLength={8}
                      value={resetConfirmPassword}
                      onChange={(e) => setResetConfirmPassword(e.target.value)}
                      autoComplete="new-password"
                      placeholder="Re-enter new password"
                      className="w-full px-4 py-3 pr-11 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-body text-sm placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 p-1 cursor-pointer bg-transparent border-0"
                    >
                      {showConfirmPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="crush-btn crush-btn-primary w-full text-center block no-underline py-3.5 text-xs tracking-widest cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting ? 'Updating Password...' : 'Save New Password →'}
                </button>
              </Form>

              <Form method="POST" action="/account" className="text-center">
                <input type="hidden" name="intent" value="cancel_otp" />
                <button
                  type="submit"
                  onClick={() => setCancelledOtp(true)}
                  className="text-[11px] text-neutral-500 hover:text-neutral-900 hover:underline cursor-pointer bg-transparent border-0 p-0"
                >
                  Back to Sign In ↩
                </button>
              </Form>
            </div>
          ) : (
            /* STANDARD TABBED AUTHENTICATION VIEW */
            <div>
              <p className="font-display text-[10px] sm:text-xs tracking-[0.25em] uppercase text-[var(--color-stone-light)] mb-2">
                Atelier Client Portal · SS 2026
              </p>
              <h1 className="font-display font-semibold text-2xl sm:text-3xl tracking-wider uppercase text-[var(--color-ink)] mb-3">
                {activeTab === 'login' ? 'Sign In to CRUSH' : 'Create Your Account'}
              </h1>
              <p className="font-body text-xs sm:text-sm text-[var(--color-ink)]/70 mb-6 leading-relaxed">
                {activeTab === 'login'
                  ? 'Access your curated orders, atelier appointments, and saved delivery preferences.'
                  : 'Register for privileged access, runway capsule previews, and bespoke fittings.'}
              </p>

              {/* Clean Tab Switcher inside the card */}
              <div className="flex border border-neutral-300 bg-neutral-100/90 p-1 mb-6 rounded-xl" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'login'}
                  onClick={() => switchTab('login')}
                  className={`flex-1 py-2.5 rounded-lg font-display text-[11px] font-bold tracking-wider uppercase transition-all duration-200 cursor-pointer ${
                    activeTab === 'login'
                      ? 'bg-neutral-900 text-white shadow-xs'
                      : 'text-neutral-500 hover:text-neutral-900 bg-transparent border-0'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'signup'}
                  onClick={() => switchTab('signup')}
                  className={`flex-1 py-2.5 rounded-lg font-display text-[11px] font-bold tracking-wider uppercase transition-all duration-200 cursor-pointer ${
                    activeTab === 'signup'
                      ? 'bg-neutral-900 text-white shadow-xs'
                      : 'text-neutral-500 hover:text-neutral-900 bg-transparent border-0'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {/* Validation Error Banner */}
              {actionData?.error && (
                <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-body text-left flex items-start gap-2.5 animate-fadeIn">
                  <span className="font-bold text-sm leading-none mt-0.5 text-rose-600">⚠️</span>
                  <span className="font-medium leading-relaxed">{actionData.error}</span>
                </div>
              )}

              {/* Success Banner */}
              {(actionData?.success || resetCompleted) && (
                <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-body text-left flex items-start gap-2.5 animate-fadeIn">
                  <span className="font-bold text-sm leading-none mt-0.5 text-emerald-600">✓</span>
                  <span className="font-medium leading-relaxed">
                    {actionData?.success || 'Password reset successfully. You can now sign in with your new password.'}
                  </span>
                </div>
              )}

              {/* ============================================================== */}
              {/* TAB 1: SIGN IN / FORGOT PASSWORD */}
              {/* ============================================================== */}
              {activeTab === 'login' && (
                <div className="space-y-4 text-left">
                  {loginMethod === 'forgot' ? (
                    /* FORGOT PASSWORD STEP 1: ENTER EMAIL TO RECEIVE OTP */
                    <Form method="POST" className="space-y-4">
                      <input type="hidden" name="intent" value="send_reset_otp" />

                      <div>
                        <label
                          htmlFor="reset-email"
                          className="block font-display text-[10px] font-bold uppercase tracking-widest text-neutral-600 mb-1.5"
                        >
                          Account Email Address
                        </label>
                        <input
                          id="reset-email"
                          type="email"
                          name="email"
                          required
                          autoComplete="email"
                          placeholder="client@crush-clothing.com"
                          className="w-full px-4 py-3 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-body text-sm placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-all"
                        />
                      </div>

                      <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200/80 flex items-center gap-2.5 text-xs text-neutral-600 font-body">
                        <span className="text-sm">🔐</span>
                        <span>We will email a 6-digit OTP code so you can verify and reset your password right here.</span>
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="crush-btn crush-btn-primary w-full text-center block no-underline py-3.5 text-xs tracking-widest cursor-pointer disabled:opacity-60"
                      >
                        {isSubmitting ? 'Sending Reset OTP...' : 'Send Password Reset OTP →'}
                      </button>

                      <div className="text-center pt-2">
                        <button
                          type="button"
                          onClick={() => setLoginMethod('password')}
                          className="text-[11px] font-display uppercase tracking-wider text-neutral-500 hover:text-neutral-900 transition-colors bg-transparent border-0 cursor-pointer p-0"
                        >
                          Back to Sign In ↩
                        </button>
                      </div>
                    </Form>
                  ) : loginMethod === 'otp' ? (
                    /* PASSWORDLESS 1-TIME SECURITY CODE SIGN IN (DEFAULT LUXURY UX) */
                    <Form method="POST" className="space-y-4">
                      <input type="hidden" name="intent" value="send_login_otp" />

                      <div>
                        <label
                          htmlFor="login-otp-email"
                          className="block font-display text-[10px] font-bold uppercase tracking-widest text-neutral-600 mb-1.5"
                        >
                          Email Address
                        </label>
                        <input
                          id="login-otp-email"
                          type="email"
                          name="email"
                          required
                          autoComplete="email"
                          placeholder="client@crush-clothing.com"
                          className="w-full px-4 py-3 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-body text-sm placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-all"
                        />
                      </div>

                      <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200/80 flex items-center gap-2.5 text-xs text-neutral-600 font-body">
                        <span className="text-sm">✨</span>
                        <span>We will send a 6-digit security code to your email for passwordless sign-in.</span>
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="crush-btn crush-btn-primary w-full text-center block no-underline py-3.5 text-xs tracking-widest cursor-pointer disabled:opacity-60"
                      >
                        {isSubmitting ? (
                          <span className="flex items-center justify-center gap-2">
                            <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                            </svg>
                            Sending Security Code...
                          </span>
                        ) : (
                          'Send 1-Time Security Code →'
                        )}
                      </button>

                      <div className="flex items-center justify-between pt-2">
                        <button
                          type="button"
                          onClick={() => setLoginMethod('password')}
                          className="text-[11px] font-display uppercase tracking-wider text-neutral-500 hover:text-neutral-900 transition-colors bg-transparent border-0 cursor-pointer p-0"
                        >
                          Sign in with password ▾
                        </button>
                        <button
                          type="button"
                          onClick={() => setLoginMethod('forgot')}
                          className="text-[11px] font-display uppercase tracking-wider text-neutral-500 hover:text-neutral-900 underline underline-offset-2 transition-colors bg-transparent border-0 cursor-pointer p-0"
                        >
                          Forgot password?
                        </button>
                      </div>
                    </Form>
                  ) : (
                    /* TRADITIONAL PASSWORD SIGN IN */
                    <Form method="POST" className="space-y-4">
                      <input type="hidden" name="intent" value="login" />

                      <div>
                        <label
                          htmlFor="login-email"
                          className="block font-display text-[10px] font-bold uppercase tracking-widest text-neutral-600 mb-1.5"
                        >
                          Email Address
                        </label>
                        <input
                          id="login-email"
                          type="email"
                          name="email"
                          required
                          autoComplete="email"
                          placeholder="client@crush-clothing.com"
                          className="w-full px-4 py-3 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-body text-sm placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-all"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label
                            htmlFor="login-password"
                            className="block font-display text-[10px] font-bold uppercase tracking-widest text-neutral-600"
                          >
                            Password
                          </label>
                          <button
                            type="button"
                            onClick={() => setLoginMethod('forgot')}
                            className="font-display text-[11px] text-neutral-500 hover:text-neutral-900 underline underline-offset-2 transition-colors cursor-pointer bg-transparent border-0 p-0"
                          >
                            Forgot password?
                          </button>
                        </div>

                        <div className="relative">
                          <input
                            id="login-password"
                            type={showPassword ? 'text' : 'password'}
                            name="password"
                            required
                            autoComplete="current-password"
                            placeholder="••••••••••••"
                            className="w-full px-4 py-3 pr-11 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-body text-sm placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-all"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 p-1 cursor-pointer bg-transparent border-0"
                          >
                            {showPassword ? (
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                              </svg>
                            ) : (
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                            )}
                          </button>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="crush-btn crush-btn-primary w-full text-center block no-underline py-3 text-xs tracking-widest cursor-pointer disabled:opacity-60"
                      >
                        {isSubmitting ? 'Signing In...' : 'Sign In with Password →'}
                      </button>

                      <div className="text-center pt-2">
                        <button
                          type="button"
                          onClick={() => setLoginMethod('otp')}
                          className="text-[11px] font-display uppercase tracking-wider text-neutral-500 hover:text-neutral-900 transition-colors bg-transparent border-0 cursor-pointer p-0"
                        >
                          Or sign in with 1-Time Security Code (Passwordless) ▴
                        </button>
                      </div>
                    </Form>
                  )}
                </div>
              )}

              {/* ============================================================== */}
              {/* TAB 2: SIGN UP (CREATE ACCOUNT) FORM */}
              {/* ============================================================== */}
              {activeTab === 'signup' && (
                <Form method="POST" className="space-y-4 text-left">
                  <input type="hidden" name="intent" value="send_signup_otp" />

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="signup-firstName"
                        className="block font-display text-[10px] font-bold uppercase tracking-widest text-neutral-600 mb-1.5"
                      >
                        First Name
                      </label>
                      <input
                        id="signup-firstName"
                        type="text"
                        name="firstName"
                        required
                        autoComplete="given-name"
                        placeholder="Elena"
                        className="w-full px-4 py-3 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-body text-sm placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-all"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="signup-lastName"
                        className="block font-display text-[10px] font-bold uppercase tracking-widest text-neutral-600 mb-1.5"
                      >
                        Last Name
                      </label>
                      <input
                        id="signup-lastName"
                        type="text"
                        name="lastName"
                        required
                        autoComplete="family-name"
                        placeholder="Vance"
                        className="w-full px-4 py-3 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-body text-sm placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="signup-email"
                      className="block font-display text-[10px] font-bold uppercase tracking-widest text-neutral-600 mb-1.5"
                    >
                      Email Address
                    </label>
                    <input
                      id="signup-email"
                      type="email"
                      name="email"
                      required
                      autoComplete="email"
                      placeholder="client@crush-clothing.com"
                      className="w-full px-4 py-3 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-body text-sm placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-all"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="signup-password"
                        className="block font-display text-[10px] font-bold uppercase tracking-widest text-neutral-600"
                      >
                        Password
                      </label>
                      <span className={`text-[10px] font-display uppercase tracking-wider font-semibold ${
                        strength.score === 1 ? 'text-rose-600' : strength.score === 2 ? 'text-amber-600' : 'text-emerald-700'
                      }`}>
                        {strength.label}
                      </span>
                    </div>

                    <div className="relative">
                      <input
                        id="signup-password"
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        required
                        minLength={8}
                        value={signupPassword}
                        onChange={(e) => setSignupPassword(e.target.value)}
                        autoComplete="new-password"
                        placeholder="Minimum 8 characters"
                        className="w-full px-4 py-3 pr-11 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-body text-sm placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 p-1 cursor-pointer bg-transparent border-0"
                      >
                        {showPassword ? (
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        )}
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 mt-2">
                      <div className={`h-1 rounded-full transition-all duration-300 ${signupPassword ? strength.color : 'bg-neutral-200'}`} />
                      <div className={`h-full h-1 rounded-full transition-all duration-300 ${strength.score >= 2 ? strength.color : 'bg-neutral-200'}`} />
                      <div className={`h-full h-1 rounded-full transition-all duration-300 ${strength.score >= 3 ? strength.color : 'bg-neutral-200'}`} />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="signup-confirmPassword"
                      className="block font-display text-[10px] font-bold uppercase tracking-widest text-neutral-600 mb-1.5"
                    >
                      Confirm Password
                    </label>
                    <div className="relative">
                      <input
                        id="signup-confirmPassword"
                        type={showConfirmPassword ? 'text' : 'password'}
                        name="confirmPassword"
                        required
                        value={signupConfirmPassword}
                        onChange={(e) => setSignupConfirmPassword(e.target.value)}
                        autoComplete="new-password"
                        placeholder="Re-enter password"
                        className="w-full px-4 py-3 pr-11 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-body text-sm placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 p-1 cursor-pointer bg-transparent border-0"
                      >
                        {showConfirmPassword ? (
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        )}
                      </button>
                    </div>

                    {signupConfirmPassword && (
                      <div className="mt-1 flex items-center gap-1.5 text-[11px] font-body">
                        {signupPassword === signupConfirmPassword ? (
                          <span className="text-emerald-700 font-medium flex items-center gap-1">
                            <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                            Passwords match
                          </span>
                        ) : (
                          <span className="text-rose-600 font-medium flex items-center gap-1">
                            <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                            </svg>
                            Passwords do not match
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="pt-1">
                    <label className="flex items-start gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        name="newsletter"
                        defaultChecked
                        className="w-4 h-4 mt-0.5 rounded border-neutral-300 text-neutral-900 focus:ring-neutral-900"
                      />
                      <span className="font-body text-xs text-neutral-600 leading-snug">
                        Enroll in CRUSH Atelier updates for private drops and runway previews.
                      </span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="crush-btn crush-btn-primary w-full text-center block no-underline py-3.5 text-xs tracking-widest cursor-pointer disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <span className="flex items-center justify-center gap-2">
                        <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                        </svg>
                        Generating Security Code...
                      </span>
                    ) : (
                      'Continue & Verify Email (Send OTP) →'
                    )}
                  </button>
                </Form>
              )}

              {/* Secondary Action */}
              <div className="mt-6 pt-5 border-t border-neutral-200/80">
                <Link
                  to="/collections/all"
                  className="crush-btn crush-btn-secondary w-full text-center block no-underline py-2.5 text-[11px]"
                >
                  Continue Exploring Catalog
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==========================================================================
  // AUTHENTICATED ATELIER CLIENT VIEW
  // ==========================================================================
  const heading = customer.firstName
    ? `Welcome, ${customer.firstName}`
    : 'Atelier Client Account';

  return (
    <div className="min-h-[70vh] bg-[var(--color-ivory)] py-12 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
      <div className="border-b border-[var(--color-stone)] pb-6 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <p className="font-display text-[10px] tracking-[0.25em] uppercase text-[var(--color-stone-light)] m-0">
              CRUSH Atelier Client
            </p>
            {isDemo && (
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[9px] font-mono font-semibold tracking-wider uppercase">
                AUTHENTICATED CLIENT
              </span>
            )}
          </div>
          <h1 className="font-display font-semibold text-2xl sm:text-3xl tracking-wide uppercase text-[var(--color-ink)] m-0">
            {heading}
          </h1>
        </div>
        <AccountMenu />
      </div>

      <div className="bg-white/70 border border-[var(--color-stone)] p-6 sm:p-8 rounded-2xl shadow-xs">
        <Outlet context={{customer}} />
      </div>
    </div>
  );
}

function AccountMenu() {
  function isActiveStyle({isActive}: {isActive: boolean}) {
    return {
      fontWeight: isActive ? 600 : 400,
      opacity: isActive ? 1 : 0.65,
    };
  }

  return (
    <nav className="flex items-center gap-4 text-xs font-display tracking-widest uppercase">
      <NavLink to="/account/orders" style={isActiveStyle} className="text-[var(--color-ink)] no-underline hover:opacity-100 transition-opacity">
        Orders
      </NavLink>
      <span className="text-[var(--color-stone)]">·</span>
      <NavLink to="/account/profile" style={isActiveStyle} className="text-[var(--color-ink)] no-underline hover:opacity-100 transition-opacity">
        Profile
      </NavLink>
      <span className="text-[var(--color-stone)]">·</span>
      <NavLink to="/account/addresses" style={isActiveStyle} className="text-[var(--color-ink)] no-underline hover:opacity-100 transition-opacity">
        Addresses
      </NavLink>
      <span className="text-[var(--color-stone)]">·</span>
      <Logout />
    </nav>
  );
}

function Logout() {
  return (
    <Form className="inline-block m-0 p-0" method="POST" action="/account" replace>
      <input type="hidden" name="intent" value="logout" />
      <button
        type="submit"
        className="font-display text-xs tracking-widest uppercase text-[var(--color-ink)] opacity-65 hover:opacity-100 transition-opacity bg-transparent border-0 cursor-pointer p-0"
      >
        Sign out
      </button>
    </Form>
  );
}
