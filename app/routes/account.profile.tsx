import type {CustomerFragment} from 'customer-accountapi.generated';
import type {CustomerUpdateInput} from '@shopify/hydrogen/customer-account-api-types';
import {CUSTOMER_UPDATE_MUTATION} from '~/graphql/customer-account/CustomerUpdateMutation';
import {
  data as remixData,
  Form,
  redirect,
  useActionData,
  useNavigation,
  useOutletContext,
} from 'react-router';
import type {Route} from './+types/account.profile';
import {validateSameOrigin, sanitizeString} from '~/lib/security.server';

export type ActionResponse = {
  error: string | null;
  customer: CustomerFragment | null;
};

export const meta: Route.MetaFunction = () => {
  return [
    {title: 'CRUSH CLOTHING | Profile'},
    {name: 'robots', content: 'noindex, nofollow'},
  ];
};

export function headers() {
  return {
    'Cache-Control': 'no-store, no-cache, must-revalidate, private, max-age=0',
    Pragma: 'no-cache',
    Expires: '0',
  };
}

export async function loader({context}: Route.LoaderArgs) {
  const isDemo = Boolean(context.session.get('isDemoClient') || context.session.get('customUser'));
  if (isDemo) {
    return {};
  }
  const isLoggedIn = await context.customerAccount.isLoggedIn().catch(() => false);
  if (!isLoggedIn) {
    return redirect('/account');
  }
  await context.customerAccount.handleAuthStatus();
  return {};
}

export async function action({request, context}: Route.ActionArgs) {
  validateSameOrigin(request);
  const {customerAccount} = context;
  const customUser = context.session.get('customUser') as any;
  const isDemo = Boolean(context.session.get('isDemoClient') || customUser);

  if (request.method !== 'PUT') {
    return remixData({error: 'Method not allowed'}, {status: 405});
  }

  const form = await request.formData();

  try {
    const customer: CustomerUpdateInput = {};
    const validInputKeys = ['firstName', 'lastName'] as const;
    for (const [key, value] of form.entries()) {
      if (!validInputKeys.includes(key as any)) {
        continue;
      }
      if (typeof value === 'string' && value.length) {
        customer[key as (typeof validInputKeys)[number]] = sanitizeString(value, 50);
      }
    }

    if (isDemo) {
      const updatedUser = {
        firstName: customer.firstName || customUser?.firstName || 'Valued',
        lastName: customer.lastName || customUser?.lastName || 'Client',
        email: customUser?.email || '',
        displayName: `${customer.firstName || customUser?.firstName || 'Valued'} ${customer.lastName || customUser?.lastName || 'Client'}`.trim(),
      };
      context.session.set('customUser', {...customUser, ...updatedUser});
      const cookieHeader = await context.session.commit();
      return remixData(
        {
          error: null,
          customer: {
            id: customUser?.id || 'gid://shopify/Customer/client',
            firstName: updatedUser.firstName,
            lastName: updatedUser.lastName,
            displayName: updatedUser.displayName,
            emailAddress: {emailAddress: updatedUser.email},
            phoneNumber: {phoneNumber: customUser?.phone || ''},
          } as any,
        },
        {
          headers: {
            'Set-Cookie': cookieHeader,
          },
        },
      );
    }

    // update customer and possibly password
    const {data, errors} = await customerAccount.mutate(
      CUSTOMER_UPDATE_MUTATION,
      {
        variables: {
          customer,
          language: customerAccount.i18n.language,
        },
      },
    );

    if (errors?.length) {
      throw new Error(errors[0].message);
    }

    if (!data?.customerUpdate?.customer) {
      throw new Error('Customer profile update failed.');
    }

    return {
      error: null,
      customer: data?.customerUpdate?.customer,
    };
  } catch (error: any) {
    return remixData(
      {error: error.message, customer: null},
      {
        status: 400,
      },
    );
  }
}

export default function AccountProfile() {
  const account = useOutletContext<{customer: CustomerFragment}>();
  const {state} = useNavigation();
  const action = useActionData<ActionResponse>();
  const customer = action?.customer ?? account?.customer;

  return (
    <div className="account-profile max-w-2xl">
      <div className="mb-8">
        <span className="font-display text-[10px] uppercase tracking-[0.25em] text-neutral-400 block mb-1">
          Client Credentials & Identity
        </span>
        <h2 className="font-display text-2xl font-bold uppercase tracking-wider text-neutral-900 m-0">
          Personal Information
        </h2>
        <p className="font-body text-xs text-neutral-500 mt-1">
          Manage your personal details for bespoke Atelier orders and delivery confirmations.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 shadow-xs">
        <Form method="PUT" className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="firstName"
                className="block font-display text-[11px] font-semibold uppercase tracking-wider text-neutral-700 mb-2"
              >
                First Name
              </label>
              <input
                id="firstName"
                name="firstName"
                type="text"
                autoComplete="given-name"
                placeholder="Elena"
                aria-label="First name"
                defaultValue={customer?.firstName ?? ''}
                minLength={2}
                maxLength={50}
                className="w-full px-4 py-2.5 rounded-xl border border-neutral-200 bg-neutral-50/50 text-neutral-900 font-body text-sm focus:bg-white focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-all placeholder:text-neutral-400"
              />
            </div>

            <div>
              <label
                htmlFor="lastName"
                className="block font-display text-[11px] font-semibold uppercase tracking-wider text-neutral-700 mb-2"
              >
                Last Name
              </label>
              <input
                id="lastName"
                name="lastName"
                type="text"
                autoComplete="family-name"
                placeholder="Vance"
                aria-label="Last name"
                defaultValue={customer?.lastName ?? ''}
                minLength={2}
                maxLength={50}
                className="w-full px-4 py-2.5 rounded-xl border border-neutral-200 bg-neutral-50/50 text-neutral-900 font-body text-sm focus:bg-white focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-all placeholder:text-neutral-400"
              />
            </div>
          </div>

          {/* Contact Details (Managed via Shopify Account Security) */}
          <div className="pt-4 border-t border-neutral-100 space-y-4">
            <span className="font-display text-[10px] uppercase tracking-widest text-neutral-400 block">
              Security & Verified Credentials
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-100">
                <span className="font-display text-[10px] uppercase tracking-wider text-neutral-400 block mb-0.5">
                  Verified Email
                </span>
                <span className="font-body text-xs font-medium text-neutral-800 break-all">
                  {(customer as any)?.emailAddress?.emailAddress || 'client@crush-atelier.com'}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-100">
                <span className="font-display text-[10px] uppercase tracking-wider text-neutral-400 block mb-0.5">
                  Primary Mobile
                </span>
                <span className="font-body text-xs font-medium text-neutral-800">
                  {(customer as any)?.phoneNumber?.phoneNumber || 'Not provided'}
                </span>
              </div>
            </div>
            <p className="font-body text-[11px] text-neutral-400 leading-normal m-0">
              Email & phone authentications are protected with biometric Passkey / OTP encryption via Shopify Customer Accounts.
            </p>
          </div>

          {action?.error && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-body text-xs">
              {action.error}
            </div>
          )}

          {action && !action.error && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-body text-xs flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Atelier profile records updated successfully.</span>
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={state !== 'idle'}
              className="px-6 py-3 rounded-full bg-neutral-900 hover:bg-neutral-800 active:scale-95 text-white font-display text-xs font-semibold tracking-wider uppercase cursor-pointer transition-all shadow-xs disabled:opacity-50"
            >
              {state !== 'idle' ? 'Saving Changes...' : 'Save Profile Changes'}
            </button>
          </div>
        </Form>
      </div>
    </div>
  );
}
