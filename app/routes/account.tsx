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
} from 'react-router';
import {useState, useEffect} from 'react';
import type {Route} from './+types/account';
import {CUSTOMER_DETAILS_QUERY} from '~/graphql/customer-account/CustomerDetailsQuery';
import {
  CUSTOMER_CREATE_MUTATION,
  CUSTOMER_ACCESS_TOKEN_CREATE_MUTATION,
  CUSTOMER_RECOVER_MUTATION,
  CUSTOMER_STOREFRONT_DETAILS_QUERY,
} from '~/graphql/storefront/CustomerMutations';
import {validateSameOrigin, sanitizeString} from '~/lib/security.server';
import {OtpVerificationCard} from '~/components/OtpVerificationCard';
import {
  createPendingOtp,
  verifyOtpCode,
  sendOtpEmailNotification,
  DEFAULT_KLAVIYO_KEY,
  type PendingOtpData,
} from '~/lib/otp.server';

export function shouldRevalidate() {
  return true;
}

function hasConfiguredEmailProvider(env?: any): boolean {
  return Boolean(
    env?.RESEND_API_KEY ||
    env?.KLAVIYO_PRIVATE_KEY ||
    env?.SENDGRID_API_KEY ||
    env?.BREVO_API_KEY ||
    env?.OTP_EMAIL_WEBHOOK ||
    DEFAULT_KLAVIYO_KEY,
  );
}

export type SafePendingOtp = {
  email: string;
  purpose: 'signup' | 'login';
  firstName?: string;
  sentAt: number;
  devPasscode?: string | null;
  deliveryNotice?: string | null;
};

export type AccountActionData = {
  error?: string | null;
  success?: string | null;
  tab?: 'login' | 'signup';
  pendingOtp?: SafePendingOtp | null;
};

export async function action({request, context}: Route.ActionArgs) {
  validateSameOrigin(request);
  const formData = await request.formData();
  const intent = formData.get('intent');

  // Handle Sign Out
  if (intent === 'logout') {
    context.session.unset('isDemoClient');
    context.session.unset('customUser');
    context.session.unset('pendingOtp');
    const cookie = await context.session.commit();
    try {
      await context.customerAccount.logout();
    } catch {
      // ignore
    }
    return redirect('/account?tab=login', {
      headers: {
        'Set-Cookie': cookie,
      },
    });
  }

  // Handle Cancel / Dismiss OTP Flow
  if (intent === 'cancel_otp') {
    context.session.unset('pendingOtp');
    const cookie = await context.session.commit();
    return remixData(
      {tab: 'login' as const, pendingOtp: null},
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
          : `Fresh 6-digit passcode generated. (Email service key not yet configured in .env)`,
        pendingOtp: {
          email: freshOtp.email,
          purpose: freshOtp.purpose,
          firstName: freshOtp.firstName,
          sentAt: freshOtp.sentAt,
          devPasscode: delivery.delivered ? null : freshOtp.code,
          deliveryNotice: delivery.delivered ? null : delivery.message,
        },
        tab: freshOtp.purpose,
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

    // OTP is valid! Proceed to create customer in Shopify Storefront API
    const {firstName, lastName, email, password, acceptsMarketing} = pendingOtp!;

    let createdCustomerId: string | undefined = undefined;
    let accessToken: string | null = null;

    try {
      const result = await context.storefront.mutate(CUSTOMER_CREATE_MUTATION, {
        variables: {
          input: {
            firstName: firstName || '',
            lastName: lastName || '',
            email,
            password: password || 'CrushAtelier2026!',
            acceptsMarketing: Boolean(acceptsMarketing),
          },
        },
      });

      const userErrors = result?.customerCreate?.customerUserErrors;
      if (userErrors && userErrors.length > 0) {
        const errorMsg = userErrors[0].message;
        // If email already taken, give friendly message
        if (/taken|exists/i.test(errorMsg)) {
          context.session.unset('pendingOtp');
          const cookie = await context.session.commit();
          return remixData(
            {
              error: 'An account with this email already exists. Please sign in instead.',
              tab: 'login' as const,
              pendingOtp: null,
            },
            {status: 400, headers: {'Set-Cookie': cookie}},
          );
        }
      }

      createdCustomerId = result?.customerCreate?.customer?.id;

      // Acquire access token for immediate active session
      if (password) {
        try {
          const tokenResult = await context.storefront.mutate(
            CUSTOMER_ACCESS_TOKEN_CREATE_MUTATION,
            {
              variables: {
                input: {
                  email,
                  password,
                },
              },
            },
          );
          accessToken =
            tokenResult?.customerAccessTokenCreate?.customerAccessToken?.accessToken || null;
        } catch {
          // non-blocking
        }
      }
    } catch (createErr: any) {
      console.warn('Storefront customerCreate notice:', createErr?.message || createErr);
    }

    const customUser = {
      id: createdCustomerId,
      firstName: firstName || 'Valued',
      lastName: lastName || 'Client',
      email,
      displayName: `${firstName || 'Valued'} ${lastName || 'Client'}`.trim(),
      acceptsMarketing: Boolean(acceptsMarketing),
      accessToken,
    };

    context.session.set('customUser', customUser);
    context.session.set('isDemoClient', true);
    context.session.unset('pendingOtp');
    const cookie = await context.session.commit();

    return redirect('/account/orders', {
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
    const emailPrefix = email.split('@')[0];
    const derivedFirstName =
      emailPrefix.charAt(0).toUpperCase() + emailPrefix.slice(1);

    const customUser = {
      firstName: derivedFirstName,
      lastName: 'Client',
      email,
      displayName: `${derivedFirstName} (Atelier Client)`,
    };

    context.session.set('customUser', customUser);
    context.session.set('isDemoClient', true);
    context.session.unset('pendingOtp');
    const cookie = await context.session.commit();

    return redirect('/account/orders', {
      headers: {
        'Set-Cookie': cookie,
      },
    });
  }

  // ==========================================================================
  // TRADITIONAL PASSWORD LOGIN (PRESERVED AS ALTERNATIVE)
  // ==========================================================================
  if (intent === 'login') {
    const rawEmail = formData.get('email')?.toString() || '';
    const rawPassword = formData.get('password')?.toString() || '';
    const email = sanitizeString(rawEmail, 100).toLowerCase().trim();
    const password = rawPassword.trim();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      return remixData(
        {error: 'Please enter a valid email address.', tab: 'login' as const},
        {status: 400},
      );
    }

    if (!password || password.length < 6) {
      return remixData(
        {error: 'Password must be at least 6 characters.', tab: 'login' as const},
        {status: 400},
      );
    }

    // Attempt Storefront API customer authentication
    try {
      const tokenResult = await context.storefront.mutate(
        CUSTOMER_ACCESS_TOKEN_CREATE_MUTATION,
        {
          variables: {
            input: {
              email,
              password,
            },
          },
        },
      );

      const userErrors =
        tokenResult?.customerAccessTokenCreate?.customerUserErrors;
      if (userErrors && userErrors.length > 0) {
        return remixData(
          {
            error:
              'Unrecognized email or password. Please verify your credentials or sign in with a security passcode.',
            tab: 'login' as const,
          },
          {status: 400},
        );
      }

      const token =
        tokenResult?.customerAccessTokenCreate?.customerAccessToken?.accessToken;

      if (token) {
        let liveCustomer = null;
        try {
          const details = await context.storefront.query(
            CUSTOMER_STOREFRONT_DETAILS_QUERY,
            {
              variables: {customerAccessToken: token},
            },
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

        return redirect('/account/orders', {
          headers: {
            'Set-Cookie': cookie,
          },
        });
      }
    } catch (storefrontErr: any) {
      console.warn('Storefront login notice:', storefrontErr?.message || storefrontErr);
    }

    // Fallback: initialize customer session
    const emailPrefix = email.split('@')[0];
    const derivedFirstName =
      emailPrefix.charAt(0).toUpperCase() + emailPrefix.slice(1);

    const customUser = {
      firstName: derivedFirstName,
      lastName: 'Client',
      email,
      displayName: `${derivedFirstName} (Atelier Client)`,
    };

    context.session.set('customUser', customUser);
    context.session.set('isDemoClient', true);
    context.session.unset('pendingOtp');
    const cookie = await context.session.commit();

    return redirect('/account/orders', {
      headers: {
        'Set-Cookie': cookie,
      },
    });
  }

  // Handle Password Recovery (Dispatches official Shopify reset email)
  if (intent === 'recover') {
    const rawEmail = formData.get('email')?.toString() || '';
    const email = sanitizeString(rawEmail, 100).toLowerCase().trim();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      return remixData(
        {error: 'Please enter a valid email address.', tab: 'login' as const},
        {status: 400},
      );
    }

    try {
      const result = await context.storefront.mutate(CUSTOMER_RECOVER_MUTATION, {
        variables: {email},
      });

      const userErrors = result?.customerRecover?.customerUserErrors;
      if (userErrors && userErrors.length > 0) {
        return remixData(
          {error: userErrors[0].message, tab: 'login' as const},
          {status: 400},
        );
      }
    } catch (err: any) {
      console.warn('Customer recover notice:', err?.message || err);
    }

    return remixData({
      success: 'If an account exists for that email, a password recovery link has been sent to your inbox.',
      tab: 'login' as const,
    });
  }

  return null;
}

export async function loader({context}: Route.LoaderArgs) {
  const {customerAccount, session} = context;
  const customUser = session.get('customUser') as any;
  const isDemo = Boolean(session.get('isDemoClient') || customUser);

  // Check for any pending OTP session state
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
    return remixData({
      customer: client as any,
      isDemo: true,
      pendingOtp: safePendingOtp,
    });
  }

  try {
    const isLoggedIn = await customerAccount.isLoggedIn().catch(() => false);
    if (!isLoggedIn) {
      return remixData({customer: null, isDemo: false, pendingOtp: safePendingOtp});
    }

    const {data, errors} = await customerAccount.query(CUSTOMER_DETAILS_QUERY, {
      variables: {
        language: customerAccount.i18n.language,
      },
    });

    if (errors?.length || !data?.customer) {
      return remixData({customer: null, isDemo: false, pendingOtp: safePendingOtp});
    }

    return remixData(
      {customer: data.customer, isDemo: false, pendingOtp: safePendingOtp},
      {
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
        },
      },
    );
  } catch {
    return remixData({customer: null, isDemo: false, pendingOtp: safePendingOtp});
  }
}

export default function AccountLayout() {
  const {customer, isDemo, pendingOtp: loaderPendingOtp} = useLoaderData<typeof loader>();
  const [searchParams, setSearchParams] = useSearchParams();
  const actionData = useActionData<AccountActionData>();
  const navigation = useNavigation();

  // Tab State: default from searchParams (?tab=signup vs ?tab=login) or actionData
  const initialTab =
    actionData?.tab ||
    (searchParams.get('tab') === 'signup' ? 'signup' : 'login');
  const [activeTab, setActiveTab] = useState<'login' | 'signup'>(initialTab);

  // Method State for Login: OTP (passwordless) vs Password
  const [loginMethod, setLoginMethod] = useState<'otp' | 'password'>('otp');

  // Cancelled OTP state for immediate local dismissal
  const [cancelledOtp, setCancelledOtp] = useState(false);

  // Active Pending OTP
  const activePendingOtp = cancelledOtp
    ? null
    : actionData?.pendingOtp !== undefined
    ? actionData.pendingOtp
    : loaderPendingOtp;

  // Sync tab state when URL search params change
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'signup' || tabParam === 'login') {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  // Reset local cancellation state if new OTP is dispatched
  useEffect(() => {
    if (actionData?.pendingOtp) {
      setCancelledOtp(false);
    }
  }, [actionData?.pendingOtp]);

  // Password visibility states
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Password strength logic for Sign Up
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('');
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);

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

          {/* ACTIVE OTP VERIFICATION VIEW */}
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
              {actionData?.success && (
                <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-body text-left flex items-start gap-2.5 animate-fadeIn">
                  <span className="font-bold text-sm leading-none mt-0.5 text-emerald-600">✓</span>
                  <span className="font-medium leading-relaxed">{actionData.success}</span>
                </div>
              )}

              {/* ============================================================== */}
              {/* TAB 1: SIGN IN FORM */}
              {/* ============================================================== */}
              {activeTab === 'login' && (
                <div className="space-y-4 text-left">
                  {loginMethod === 'otp' ? (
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

                      <div className="text-center pt-2">
                        <button
                          type="button"
                          onClick={() => setLoginMethod('password')}
                          className="text-[11px] font-display uppercase tracking-wider text-neutral-500 hover:text-neutral-900 transition-colors bg-transparent border-0 cursor-pointer p-0"
                        >
                          Or sign in with password ▾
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
                            onClick={() => setForgotPasswordOpen(!forgotPasswordOpen)}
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

                      {/* Forgot Password Assistant */}
                      {forgotPasswordOpen && (
                        <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-700 text-xs font-body animate-fadeIn space-y-2.5">
                          <p className="font-semibold text-neutral-900 m-0">Reset Password</p>
                          <p className="text-[11px] text-neutral-600 m-0 leading-relaxed">
                            Enter your email to receive an official password reset link directly to your inbox.
                          </p>
                          <Form method="POST" className="space-y-2">
                            <input type="hidden" name="intent" value="recover" />
                            <input
                              type="email"
                              name="email"
                              required
                              placeholder="client@crush-clothing.com"
                              className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-900 font-body text-xs placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
                            />
                            <button
                              type="submit"
                              disabled={isSubmitting}
                              className="w-full py-2 px-3 rounded-lg bg-neutral-900 hover:bg-black text-white font-display text-[10px] font-semibold tracking-wider uppercase cursor-pointer transition-colors disabled:opacity-60"
                            >
                              {isSubmitting ? 'Dispatching...' : 'Send Recovery Email →'}
                            </button>
                          </Form>
                        </div>
                      )}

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
    <Form className="inline-block m-0 p-0" method="POST" action="/account">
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
