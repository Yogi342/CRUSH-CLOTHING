import {useState} from 'react';
import type {CustomerAddressInput} from '@shopify/hydrogen/customer-account-api-types';
import type {
  AddressFragment,
  CustomerFragment,
} from 'customer-accountapi.generated';
import {
  data,
  Form,
  redirect,
  useActionData,
  useNavigation,
  useOutletContext,
  type Fetcher,
} from 'react-router';
import type {Route} from './+types/account.addresses';
import {
  UPDATE_ADDRESS_MUTATION,
  DELETE_ADDRESS_MUTATION,
  CREATE_ADDRESS_MUTATION,
} from '~/graphql/customer-account/CustomerAddressMutations';
import {validateSameOrigin, sanitizeString} from '~/lib/security.server';

export type ActionResponse = {
  addressId?: string | null;
  createdAddress?: AddressFragment;
  defaultAddress?: string | null;
  deletedAddress?: string | null;
  error: Record<AddressFragment['id'], string> | null;
  updatedAddress?: AddressFragment;
};

export const meta: Route.MetaFunction = () => {
  return [
    {title: 'CRUSH CLOTHING | Addresses'},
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
  const isDemo = Boolean(context.session.get('isDemoClient') || context.session.get('customUser'));

  try {
    const form = await request.formData();

    const addressId = form.has('addressId')
      ? String(form.get('addressId'))
      : null;
    if (!addressId) {
      throw new Error('You must provide an address id.');
    }

    if (isDemo) {
      // In dev demo mode, simulate successful address mutation
      const simulatedAddress = {
        id: addressId === 'NEW_ADDRESS_ID' ? 'gid://shopify/CustomerAddress/2' : addressId,
        formatted: [
          sanitizeString(form.get('address1') || '742 Fifth Avenue', 120),
          sanitizeString(form.get('city') || 'New York', 80),
          sanitizeString(form.get('country') || 'United States', 80),
        ],
        address1: sanitizeString(form.get('address1') || '', 120),
        address2: sanitizeString(form.get('address2') || '', 120),
        city: sanitizeString(form.get('city') || '', 80),
        company: sanitizeString(form.get('company') || '', 80),
        firstName: sanitizeString(form.get('firstName') || '', 60),
        lastName: sanitizeString(form.get('lastName') || '', 60),
        phoneNumber: sanitizeString(form.get('phoneNumber') || '', 30),
        zip: sanitizeString(form.get('zip') || '', 20),
      } as unknown as AddressFragment;

      if (request.method === 'DELETE') {
        return {deletedAddress: addressId, error: null};
      }
      if (request.method === 'POST') {
        return {createdAddress: simulatedAddress, error: null};
      }
      return {updatedAddress: simulatedAddress, error: null};
    }

    // this will ensure redirecting to login never happen for mutatation
    const isLoggedIn = await customerAccount.isLoggedIn();
    if (!isLoggedIn) {
      return data(
        {error: {[addressId]: 'Unauthorized'}},
        {
          status: 401,
        },
      );
    }

    const defaultAddress = form.has('defaultAddress')
      ? String(form.get('defaultAddress')) === 'on'
      : false;
    const address: CustomerAddressInput = {};
    const keys: (keyof CustomerAddressInput)[] = [
      'address1',
      'address2',
      'city',
      'company',
      'territoryCode',
      'firstName',
      'lastName',
      'phoneNumber',
      'zoneCode',
      'zip',
    ];

    for (const key of keys) {
      const value = form.get(key);
      if (typeof value === 'string') {
        address[key] = sanitizeString(value, 150);
      }
    }

    switch (request.method) {
      case 'POST': {
        // handle new address creation
        try {
          const {data, errors} = await customerAccount.mutate(
            CREATE_ADDRESS_MUTATION,
            {
              variables: {
                address,
                defaultAddress,
                language: customerAccount.i18n.language,
              },
            },
          );

          if (errors?.length) {
            throw new Error(errors[0].message);
          }

          if (data?.customerAddressCreate?.userErrors?.length) {
            throw new Error(data?.customerAddressCreate?.userErrors[0].message);
          }

          if (!data?.customerAddressCreate?.customerAddress) {
            throw new Error('Customer address create failed.');
          }

          return {
            error: null,
            createdAddress: data?.customerAddressCreate?.customerAddress,
            defaultAddress,
          };
        } catch (error: unknown) {
          if (error instanceof Error) {
            return data(
              {error: {[addressId]: error.message}},
              {
                status: 400,
              },
            );
          }
          return data(
            {error: {[addressId]: error}},
            {
              status: 400,
            },
          );
        }
      }

      case 'PUT': {
        // handle address updates
        try {
          const {data, errors} = await customerAccount.mutate(
            UPDATE_ADDRESS_MUTATION,
            {
              variables: {
                address,
                addressId: decodeURIComponent(addressId),
                defaultAddress,
                language: customerAccount.i18n.language,
              },
            },
          );

          if (errors?.length) {
            throw new Error(errors[0].message);
          }

          if (data?.customerAddressUpdate?.userErrors?.length) {
            throw new Error(data?.customerAddressUpdate?.userErrors[0].message);
          }

          if (!data?.customerAddressUpdate?.customerAddress) {
            throw new Error('Customer address update failed.');
          }

          return {
            error: null,
            updatedAddress: address,
            defaultAddress,
          };
        } catch (error: unknown) {
          if (error instanceof Error) {
            return data(
              {error: {[addressId]: error.message}},
              {
                status: 400,
              },
            );
          }
          return data(
            {error: {[addressId]: error}},
            {
              status: 400,
            },
          );
        }
      }

      case 'DELETE': {
        // handles address deletion
        try {
          const {data, errors} = await customerAccount.mutate(
            DELETE_ADDRESS_MUTATION,
            {
              variables: {
                addressId: decodeURIComponent(addressId),
                language: customerAccount.i18n.language,
              },
            },
          );

          if (errors?.length) {
            throw new Error(errors[0].message);
          }

          if (data?.customerAddressDelete?.userErrors?.length) {
            throw new Error(data?.customerAddressDelete?.userErrors[0].message);
          }

          if (!data?.customerAddressDelete?.deletedAddressId) {
            throw new Error('Customer address delete failed.');
          }

          return {error: null, deletedAddress: addressId};
        } catch (error: unknown) {
          if (error instanceof Error) {
            return data(
              {error: {[addressId]: error.message}},
              {
                status: 400,
              },
            );
          }
          return data(
            {error: {[addressId]: error}},
            {
              status: 400,
            },
          );
        }
      }

      default: {
        return data(
          {error: {[addressId]: 'Method not allowed'}},
          {
            status: 405,
          },
        );
      }
    }
  } catch (error: unknown) {
    if (error instanceof Error) {
      return data(
        {error: error.message},
        {
          status: 400,
        },
      );
    }
    return data(
      {error},
      {
        status: 400,
      },
    );
  }
}

export default function Addresses() {
  const {customer} = useOutletContext<{customer: CustomerFragment}>();
  const {defaultAddress, addresses} = customer;
  const [showNewAddress, setShowNewAddress] = useState(false);

  return (
    <div className="account-addresses max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <span className="font-display text-[10px] uppercase tracking-[0.25em] text-neutral-400 block mb-1">
            Concierge Delivery & Fulfillment
          </span>
          <h2 className="font-display text-2xl font-bold uppercase tracking-wider text-neutral-900 m-0">
            Saved Delivery Addresses
          </h2>
          <p className="font-body text-xs text-neutral-500 mt-1">
            Maintain your preferred residences, residences abroad, and atelier delivery destinations.
          </p>
        </div>

        {!showNewAddress && (
          <button
            type="button"
            onClick={() => setShowNewAddress(true)}
            className="px-5 py-2.5 rounded-full bg-neutral-900 hover:bg-neutral-800 text-white font-display text-xs font-semibold tracking-wider uppercase transition-all shadow-xs active:scale-95 cursor-pointer shrink-0"
          >
            + Add New Address
          </button>
        )}
      </div>

      {showNewAddress && (
        <div className="mb-10 bg-white rounded-2xl border border-neutral-300 p-6 sm:p-8 shadow-sm">
          <div className="flex items-center justify-between pb-4 mb-6 border-b border-neutral-100">
            <h3 className="font-display text-base font-bold uppercase tracking-wider text-neutral-900 m-0">
              New Atelier Delivery Address
            </h3>
            <button
              type="button"
              onClick={() => setShowNewAddress(false)}
              className="text-xs font-display uppercase tracking-wider text-neutral-400 hover:text-black cursor-pointer"
            >
              Cancel ✕
            </button>
          </div>
          <NewAddressForm
            key={addresses.nodes.length}
            onComplete={() => setShowNewAddress(false)}
          />
        </div>
      )}

      {!addresses.nodes.length ? (
        <div className="py-12 text-center bg-white rounded-2xl border border-dashed border-neutral-200 p-8 my-4">
          <p className="font-display text-sm font-medium text-neutral-700">
            No delivery addresses saved yet.
          </p>
          <p className="font-body text-xs text-neutral-500 mt-1">
            Save your primary residence to accelerate checkout.
          </p>
          <div className="mt-5">
            <button
              type="button"
              onClick={() => setShowNewAddress(true)}
              className="px-5 py-2.5 rounded-full bg-neutral-900 text-white font-display text-xs uppercase tracking-wider font-semibold hover:bg-neutral-800 transition-all cursor-pointer"
            >
              + Create First Address
            </button>
          </div>
        </div>
      ) : (
        <ExistingAddresses
          addresses={addresses}
          defaultAddress={defaultAddress}
        />
      )}
    </div>
  );
}

function NewAddressForm({onComplete}: {onComplete?: () => void}) {
  const newAddress = {
    address1: '',
    address2: '',
    city: '',
    company: '',
    territoryCode: 'US',
    firstName: '',
    id: 'new',
    lastName: '',
    phoneNumber: '',
    zoneCode: 'NY',
    zip: '',
  } as CustomerAddressInput;

  return (
    <AddressForm
      addressId={'NEW_ADDRESS_ID'}
      address={newAddress}
      defaultAddress={null}
    >
      {({stateForMethod}) => (
        <div className="flex items-center gap-3 pt-4 border-t border-neutral-100">
          <button
            disabled={stateForMethod('POST') !== 'idle'}
            formMethod="POST"
            type="submit"
            className="px-6 py-2.5 rounded-full bg-neutral-900 hover:bg-neutral-800 text-white font-display text-xs font-semibold tracking-wider uppercase cursor-pointer transition-all shadow-xs active:scale-95 disabled:opacity-50"
          >
            {stateForMethod('POST') !== 'idle' ? 'Creating Address...' : 'Save New Address'}
          </button>
          {onComplete && (
            <button
              type="button"
              onClick={onComplete}
              className="px-4 py-2 rounded-full border border-neutral-200 text-neutral-600 hover:text-black font-display text-xs tracking-wider uppercase transition-all cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>
      )}
    </AddressForm>
  );
}

function ExistingAddresses({
  addresses,
  defaultAddress,
}: Pick<CustomerFragment, 'addresses' | 'defaultAddress'>) {
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      {addresses.nodes.map((address) => {
        const isDefault = defaultAddress?.id === address.id;
        const isEditing = editingId === address.id;

        return (
          <div
            key={address.id}
            className={`border rounded-2xl p-6 sm:p-7 transition-all ${
              isDefault
                ? 'bg-white border-neutral-900 shadow-xs'
                : 'bg-white/80 border-neutral-200 hover:border-neutral-400'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100">
              <div className="flex items-center gap-3">
                <span className="font-display text-base font-bold tracking-wider text-neutral-900">
                  {address.firstName} {address.lastName}
                </span>
                {isDefault && (
                  <span className="px-2.5 py-0.5 rounded-full text-[9px] font-display font-semibold uppercase tracking-widest bg-neutral-900 text-white">
                    Default Destination
                  </span>
                )}
                {address.company && (
                  <span className="text-xs font-body text-neutral-500">
                    · {address.company}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setEditingId(isEditing ? null : address.id)}
                className="text-xs font-display uppercase tracking-widest font-semibold text-neutral-700 hover:text-neutral-900 underline underline-offset-4 cursor-pointer self-start sm:self-auto"
              >
                {isEditing ? 'Close Editor ✕' : 'Edit Address →'}
              </button>
            </div>

            {!isEditing ? (
              <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="font-body text-xs sm:text-sm text-neutral-600 space-y-0.5">
                  <p className="m-0 font-medium text-neutral-900">{address.address1}</p>
                  {address.address2 && <p className="m-0">{address.address2}</p>}
                  <p className="m-0">
                    {address.city}, {address.zoneCode || ''} {address.zip}
                  </p>
                  {address.phoneNumber && (
                    <p className="m-0 pt-1 text-neutral-400 text-xs">
                      Tel: {address.phoneNumber}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="pt-6">
                <AddressForm
                  addressId={address.id}
                  address={address}
                  defaultAddress={defaultAddress}
                >
                  {({stateForMethod}) => (
                    <div className="flex items-center gap-3 pt-4 border-t border-neutral-100">
                      <button
                        disabled={stateForMethod('PUT') !== 'idle'}
                        formMethod="PUT"
                        type="submit"
                        className="px-5 py-2.5 rounded-full bg-neutral-900 hover:bg-neutral-800 active:scale-95 text-white font-display text-xs font-semibold tracking-wider uppercase cursor-pointer transition-all shadow-xs disabled:opacity-50"
                      >
                        {stateForMethod('PUT') !== 'idle' ? 'Saving Changes...' : 'Save Updates'}
                      </button>
                      <button
                        disabled={stateForMethod('DELETE') !== 'idle'}
                        formMethod="DELETE"
                        type="submit"
                        className="px-4 py-2 rounded-full border border-neutral-300 text-neutral-600 hover:border-rose-500 hover:text-rose-600 font-display text-xs tracking-wider uppercase cursor-pointer transition-all disabled:opacity-50"
                      >
                        {stateForMethod('DELETE') !== 'idle' ? 'Removing...' : 'Delete Address'}
                      </button>
                    </div>
                  )}
                </AddressForm>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function AddressForm({
  addressId,
  address,
  defaultAddress,
  children,
}: {
  addressId: AddressFragment['id'];
  address: CustomerAddressInput;
  defaultAddress: CustomerFragment['defaultAddress'];
  children: (props: {
    stateForMethod: (method: 'PUT' | 'POST' | 'DELETE') => Fetcher['state'];
  }) => React.ReactNode;
}) {
  const {state, formMethod} = useNavigation();
  const action = useActionData<ActionResponse>();
  const error = action?.error?.[addressId];
  const isDefaultAddress = defaultAddress?.id === addressId;

  return (
    <Form id={addressId} className="space-y-4">
      <input type="hidden" name="addressId" defaultValue={addressId} />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor={`firstName-${addressId}`}
            className="block font-display text-[11px] font-semibold uppercase tracking-wider text-neutral-700 mb-1"
          >
            First Name*
          </label>
          <input
            id={`firstName-${addressId}`}
            name="firstName"
            type="text"
            autoComplete="given-name"
            defaultValue={address?.firstName ?? ''}
            placeholder="Elena"
            required
            className="w-full px-3.5 py-2 rounded-xl border border-neutral-200 bg-neutral-50/50 text-neutral-900 font-body text-xs sm:text-sm focus:bg-white focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-all placeholder:text-neutral-400"
          />
        </div>

        <div>
          <label
            htmlFor={`lastName-${addressId}`}
            className="block font-display text-[11px] font-semibold uppercase tracking-wider text-neutral-700 mb-1"
          >
            Last Name*
          </label>
          <input
            id={`lastName-${addressId}`}
            name="lastName"
            type="text"
            autoComplete="family-name"
            defaultValue={address?.lastName ?? ''}
            placeholder="Vance"
            required
            className="w-full px-3.5 py-2 rounded-xl border border-neutral-200 bg-neutral-50/50 text-neutral-900 font-body text-xs sm:text-sm focus:bg-white focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-all placeholder:text-neutral-400"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor={`company-${addressId}`}
            className="block font-display text-[11px] font-semibold uppercase tracking-wider text-neutral-700 mb-1"
          >
            Company / Apartment
          </label>
          <input
            id={`company-${addressId}`}
            name="company"
            type="text"
            autoComplete="organization"
            defaultValue={address?.company ?? ''}
            placeholder="Vance Haute Horlogerie"
            className="w-full px-3.5 py-2 rounded-xl border border-neutral-200 bg-neutral-50/50 text-neutral-900 font-body text-xs sm:text-sm focus:bg-white focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-all placeholder:text-neutral-400"
          />
        </div>

        <div>
          <label
            htmlFor={`phone-${addressId}`}
            className="block font-display text-[11px] font-semibold uppercase tracking-wider text-neutral-700 mb-1"
          >
            Contact Phone
          </label>
          <input
            id={`phone-${addressId}`}
            name="phoneNumber"
            type="tel"
            autoComplete="tel"
            defaultValue={address?.phoneNumber ?? ''}
            placeholder="+1 (212) 555-0199"
            className="w-full px-3.5 py-2 rounded-xl border border-neutral-200 bg-neutral-50/50 text-neutral-900 font-body text-xs sm:text-sm focus:bg-white focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-all placeholder:text-neutral-400"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor={`address1-${addressId}`}
          className="block font-display text-[11px] font-semibold uppercase tracking-wider text-neutral-700 mb-1"
        >
          Street Address*
        </label>
        <input
          id={`address1-${addressId}`}
          name="address1"
          type="text"
          autoComplete="address-line1"
          defaultValue={address?.address1 ?? ''}
          placeholder="742 Fifth Avenue"
          required
          className="w-full px-3.5 py-2 rounded-xl border border-neutral-200 bg-neutral-50/50 text-neutral-900 font-body text-xs sm:text-sm focus:bg-white focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-all placeholder:text-neutral-400"
        />
      </div>

      <div>
        <label
          htmlFor={`address2-${addressId}`}
          className="block font-display text-[11px] font-semibold uppercase tracking-wider text-neutral-700 mb-1"
        >
          Suite / Floor (Optional)
        </label>
        <input
          id={`address2-${addressId}`}
          name="address2"
          type="text"
          autoComplete="address-line2"
          defaultValue={address?.address2 ?? ''}
          placeholder="Suite 14B"
          className="w-full px-3.5 py-2 rounded-xl border border-neutral-200 bg-neutral-50/50 text-neutral-900 font-body text-xs sm:text-sm focus:bg-white focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-all placeholder:text-neutral-400"
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div>
          <label
            htmlFor={`city-${addressId}`}
            className="block font-display text-[11px] font-semibold uppercase tracking-wider text-neutral-700 mb-1"
          >
            City*
          </label>
          <input
            id={`city-${addressId}`}
            name="city"
            type="text"
            autoComplete="address-level2"
            defaultValue={address?.city ?? ''}
            placeholder="New York"
            required
            className="w-full px-3 py-2 rounded-xl border border-neutral-200 bg-neutral-50/50 text-neutral-900 font-body text-xs sm:text-sm focus:bg-white focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-all placeholder:text-neutral-400"
          />
        </div>

        <div>
          <label
            htmlFor={`zoneCode-${addressId}`}
            className="block font-display text-[11px] font-semibold uppercase tracking-wider text-neutral-700 mb-1"
          >
            State / Prov*
          </label>
          <input
            id={`zoneCode-${addressId}`}
            name="zoneCode"
            type="text"
            autoComplete="address-level1"
            defaultValue={address?.zoneCode ?? ''}
            placeholder="NY"
            required
            className="w-full px-3 py-2 rounded-xl border border-neutral-200 bg-neutral-50/50 text-neutral-900 font-body text-xs sm:text-sm focus:bg-white focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-all placeholder:text-neutral-400"
          />
        </div>

        <div>
          <label
            htmlFor={`zip-${addressId}`}
            className="block font-display text-[11px] font-semibold uppercase tracking-wider text-neutral-700 mb-1"
          >
            ZIP / Postal*
          </label>
          <input
            id={`zip-${addressId}`}
            name="zip"
            type="text"
            autoComplete="postal-code"
            defaultValue={address?.zip ?? ''}
            placeholder="10019"
            required
            className="w-full px-3 py-2 rounded-xl border border-neutral-200 bg-neutral-50/50 text-neutral-900 font-body text-xs sm:text-sm focus:bg-white focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-all placeholder:text-neutral-400"
          />
        </div>

        <div>
          <label
            htmlFor={`territoryCode-${addressId}`}
            className="block font-display text-[11px] font-semibold uppercase tracking-wider text-neutral-700 mb-1"
          >
            Country*
          </label>
          <input
            id={`territoryCode-${addressId}`}
            name="territoryCode"
            type="text"
            autoComplete="country"
            defaultValue={address?.territoryCode ?? 'US'}
            placeholder="US"
            required
            maxLength={2}
            className="w-full px-3 py-2 rounded-xl border border-neutral-200 bg-neutral-50/50 text-neutral-900 font-body text-xs sm:text-sm focus:bg-white focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-all uppercase placeholder:text-neutral-400"
          />
        </div>
      </div>

      <div className="pt-2 flex items-center gap-2.5">
        <input
          defaultChecked={isDefaultAddress}
          id={`defaultAddress-${addressId}`}
          name="defaultAddress"
          type="checkbox"
          className="w-4 h-4 rounded-sm border-neutral-300 text-neutral-900 focus:ring-neutral-900 cursor-pointer"
        />
        <label
          htmlFor={`defaultAddress-${addressId}`}
          className="font-display text-xs tracking-wider uppercase text-neutral-700 cursor-pointer select-none"
        >
          Set as Default Atelier Destination
        </label>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-body text-xs">
          {error}
        </div>
      )}

      {children({
        stateForMethod: (method) => (formMethod === method ? state : 'idle'),
      })}
    </Form>
  );
}
