import {
  Link,
  redirect,
  useLoaderData,
  useNavigation,
  useSearchParams,
} from 'react-router';
import type { Route } from './+types/account.orders._index';
import { useRef } from 'react';
import {
  Money,
  getPaginationVariables,
} from '@shopify/hydrogen';
import {
  buildOrderSearchQuery,
  parseOrderFilters,
  ORDER_FILTER_FIELDS,
  type OrderFilterParams,
} from '~/lib/orderFilters';
import { CUSTOMER_ORDERS_QUERY } from '~/graphql/customer-account/CustomerOrdersQuery';
import type {
  CustomerOrdersFragment,
  OrderItemFragment,
} from 'customer-accountapi.generated';
import { PaginatedResourceSection } from '~/components/PaginatedResourceSection';

type OrdersLoaderData = {
  customer: CustomerOrdersFragment;
  filters: OrderFilterParams;
};

export const meta: Route.MetaFunction = () => {
  return [{ title: 'Orders' }];
};

export async function loader({ request, context }: Route.LoaderArgs) {
  const { customerAccount, session } = context;
  const customUser = session.get('customUser') as any;
  const isDemo = Boolean(session.get('isDemoClient') || customUser);

  if (isDemo) {
    const rawOrders = customUser?.orders?.nodes;
    const ordersNodes =
      rawOrders && rawOrders.length > 0
        ? rawOrders.map((ord: any) => ({
            id: ord.id,
            number: ord.orderNumber || 1082,
            name: ord.name || '#CRUSH-1082',
            confirmationNumber: ord.name || 'CRUSH-ORD-1082',
            processedAt: ord.processedAt || new Date().toISOString(),
            financialStatus: ord.financialStatus || 'PAID',
            fulfillmentStatus: ord.fulfillmentStatus || 'FULFILLED',
            fulfillments: {
              nodes: [{status: 'SUCCESS'}],
            },
            totalPrice: ord.totalPrice || {
              amount: '420.00',
              currencyCode: 'USD',
            },
            lineItems: ord.lineItems || {
              nodes: [
                {
                  title: 'Frill Tie Shoulder Mini Dress',
                  quantity: 1,
                  variantTitle: 'Midnight Noir / S',
                  price: {
                    amount: '420.00',
                    currencyCode: 'USD',
                  },
                  image: {
                    url: 'https://cdn.shopify.com/s/files/1/0844/4359/4861/files/4a5c9b52-89bf-4835-9201-11dd8247d95a-Max-Origin.webp?v=1793609651',
                    altText: 'Frill Tie Shoulder Mini Dress',
                  },
                },
              ],
            },
          }))
        : [
            {
              id: 'gid://shopify/Order/88812',
              number: 1082,
              name: '#CRUSH-1082',
              confirmationNumber: 'CRUSH-ORD-1082',
              processedAt: '2026-05-12T14:32:00Z',
              financialStatus: 'PAID',
              fulfillmentStatus: 'FULFILLED',
              fulfillments: {
                nodes: [
                  {
                    status: 'SUCCESS',
                  },
                ],
              },
              totalPrice: {
                amount: '420.00',
                currencyCode: 'USD',
              },
              lineItems: {
                nodes: [
                  {
                    title: 'Frill Tie Shoulder Mini Dress',
                    quantity: 1,
                    variantTitle: 'Midnight Noir / S',
                    price: {
                      amount: '420.00',
                      currencyCode: 'USD',
                    },
                    image: {
                      url: 'https://cdn.shopify.com/s/files/1/0844/4359/4861/files/4a5c9b52-89bf-4835-9201-11dd8247d95a-Max-Origin.webp?v=1793609651',
                      altText: 'Frill Tie Shoulder Mini Dress',
                    },
                  },
                ],
              },
            },
          ];

    return {
      customer: {
        orders: {
          nodes: ordersNodes,
          pageInfo: {
            hasNextPage: false,
            hasPreviousPage: false,
            startCursor: null,
            endCursor: null,
          },
        },
      } as any,
      filters: {
        financialStatus: [],
        fulfillmentStatus: [],
        status: [],
        dateRange: undefined,
        searchQuery: '',
      },
    };
  }

  const isLoggedIn = await customerAccount.isLoggedIn().catch(() => false);
  if (!isLoggedIn) {
    return redirect('/account');
  }

  const paginationVariables = getPaginationVariables(request, {
    pageBy: 20,
  });

  const url = new URL(request.url);
  const filters = parseOrderFilters(url.searchParams);
  const query = buildOrderSearchQuery(filters);

  try {
    const { data, errors } = await customerAccount.query(CUSTOMER_ORDERS_QUERY, {
      variables: {
        ...paginationVariables,
        query,
        language: customerAccount.i18n.language,
      },
    });

    if (errors?.length || !data?.customer) {
      return redirect('/account');
    }

    return { customer: data.customer, filters };
  } catch {
    return redirect('/account');
  }
}

export default function Orders() {
  const { customer, filters } = useLoaderData<OrdersLoaderData>();
  const { orders } = customer;

  return (
    <div className="orders">
      <OrderSearchForm currentFilters={filters} />
      <OrdersTable orders={orders} filters={filters} />
    </div>
  );
}

function OrdersTable({
  orders,
  filters,
}: {
  orders: CustomerOrdersFragment['orders'];
  filters: OrderFilterParams;
}) {
  const hasFilters = !!(filters.name || filters.confirmationNumber);

  return (
    <div className="acccount-orders" aria-live="polite">
      {orders?.nodes.length ? (
        <PaginatedResourceSection connection={orders}>
          {({ node: order }) => <OrderItem key={order.id} order={order} />}
        </PaginatedResourceSection>
      ) : (
        <EmptyOrders hasFilters={hasFilters} />
      )}
    </div>
  );
}

function EmptyOrders({ hasFilters = false }: { hasFilters?: boolean }) {
  return (
    <div className="py-12 text-center bg-neutral-50/60 rounded-2xl border border-dashed border-neutral-200 p-8 my-4">
      <div className="w-12 h-12 rounded-full bg-neutral-100 flex items-center justify-center mx-auto mb-4 text-neutral-400">
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
        </svg>
      </div>
      {hasFilters ? (
        <>
          <p className="font-display text-sm font-medium text-neutral-700">No orders found matching your search.</p>
          <div className="mt-4">
            <Link to="/account/orders" className="text-xs font-display uppercase tracking-widest font-semibold text-neutral-900 hover:text-neutral-600 underline">
              Clear filters →
            </Link>
          </div>
        </>
      ) : (
        <>
          <p className="font-display text-sm font-medium text-neutral-700">You haven&apos;t placed any orders yet.</p>
          <p className="font-body text-xs text-neutral-500 mt-1">Discover the latest Runway and Signature capsule drops.</p>
          <div className="mt-5">
            <Link to="/collections" className="inline-block px-5 py-2.5 rounded-full bg-neutral-900 text-white font-display text-xs uppercase tracking-wider font-semibold hover:bg-neutral-800 transition-all">
              Start Shopping →
            </Link>
          </div>
        </>
      )}
    </div>
  );
}

function OrderSearchForm({
  currentFilters,
}: {
  currentFilters: OrderFilterParams;
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigation = useNavigation();
  const isSearching =
    navigation.state !== 'idle' &&
    navigation.location?.pathname?.includes('orders');
  const formRef = useRef<HTMLFormElement>(null);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const params = new URLSearchParams();

    const name = formData.get(ORDER_FILTER_FIELDS.NAME)?.toString().trim();
    const confirmationNumber = formData
      .get(ORDER_FILTER_FIELDS.CONFIRMATION_NUMBER)
      ?.toString()
      .trim();

    if (name) params.set(ORDER_FILTER_FIELDS.NAME, name);
    if (confirmationNumber)
      params.set(ORDER_FILTER_FIELDS.CONFIRMATION_NUMBER, confirmationNumber);

    setSearchParams(params);
  };

  const hasFilters = currentFilters.name || currentFilters.confirmationNumber;

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="order-search-form"
      aria-label="Search orders"
    >
      <fieldset className="order-search-fieldset">
        <legend className="order-search-legend">Filter Orders</legend>

        <div className="order-search-inputs">
          <input
            type="search"
            name={ORDER_FILTER_FIELDS.NAME}
            placeholder="Order #"
            aria-label="Order number"
            defaultValue={currentFilters.name || ''}
            className="order-search-input"
          />
          <input
            type="search"
            name={ORDER_FILTER_FIELDS.CONFIRMATION_NUMBER}
            placeholder="Confirmation #"
            aria-label="Confirmation number"
            defaultValue={currentFilters.confirmationNumber || ''}
            className="order-search-input"
          />
        </div>

        <div className="order-search-buttons flex items-center gap-2 pt-2">
          <button
            type="submit"
            disabled={isSearching}
            className="px-5 py-2 rounded-full bg-neutral-900 hover:bg-neutral-800 hover:shadow-md active:scale-95 text-white font-display text-xs font-semibold tracking-wider uppercase cursor-pointer transition-all shadow-xs active:scale-95 disabled:opacity-50"
          >
            {isSearching ? 'Searching...' : 'Search'}
          </button>
          {hasFilters && (
            <button
              type="button"
              disabled={isSearching}
              onClick={() => {
                setSearchParams(new URLSearchParams());
                formRef.current?.reset();
              }}
              className="px-4 py-2 rounded-full border border-neutral-300 text-neutral-700 hover:border-black hover:text-black font-display text-xs tracking-wider uppercase cursor-pointer transition-all"
            >
              Clear
            </button>
          )}
        </div>
      </fieldset>
    </form>
  );
}

function OrderItem({ order }: { order: OrderItemFragment }) {
  const fulfillmentsList =
    order.fulfillments &&
      typeof order.fulfillments === 'object' &&
      'nodes' in order.fulfillments &&
      Array.isArray((order.fulfillments as any).nodes)
      ? (order.fulfillments as any).nodes
      : [];
  const fulfillmentStatus =
    fulfillmentsList[0]?.status || order.fulfillmentStatus || 'UNFULFILLED';
  const orderIdEncoded = btoa(order.id);
  const formattedDate = order.processedAt
    ? new Date(order.processedAt).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
    : '';

  return (
    <div className="border border-neutral-200 bg-white p-5 sm:p-6 mb-4 rounded-xl shadow-2xs hover:border-neutral-900 transition-all">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100">
        <div>
          <div className="flex items-center gap-3">
            <Link
              to={`/account/orders/${orderIdEncoded}`}
              className="font-display text-base font-bold tracking-wider text-neutral-900 hover:text-neutral-600 no-underline"
            >
              Order #{order.number || (order as any).name?.replace('#', '') || '1082'}
            </Link>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-display font-semibold uppercase tracking-wider bg-emerald-100 text-emerald-800">
              {order.financialStatus || 'PAID'}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-display font-semibold uppercase tracking-wider bg-neutral-100 text-neutral-700">
              {fulfillmentStatus}
            </span>
          </div>
          <p className="font-body text-xs text-neutral-500 m-0 mt-1">
            Placed on {formattedDate}
            {order.confirmationNumber && ` · Confirmation #${order.confirmationNumber}`}
          </p>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-5">
          <div className="text-right">
            <span className="font-display text-[10px] uppercase tracking-widest text-neutral-400 block">
              Total Amount
            </span>
            <span className="font-display text-sm font-bold text-neutral-900">
              <Money data={order.totalPrice} />
            </span>
          </div>
          <Link
            to={`/account/orders/${orderIdEncoded}`}
            className="px-4 py-2 rounded-full bg-neutral-900 hover:bg-neutral-800 text-white font-display text-[11px] font-semibold tracking-wider uppercase no-underline transition-all active:scale-95 shrink-0"
          >
            View Details →
          </Link>
        </div>
      </div>
    </div>
  );
}
