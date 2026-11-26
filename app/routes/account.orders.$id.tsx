import {redirect, useLoaderData} from 'react-router';
import type {Route} from './+types/account.orders.$id';
import {Money, Image} from '@shopify/hydrogen';
import type {
  OrderLineItemFullFragment,
  OrderQuery,
} from 'customer-accountapi.generated';
import {CUSTOMER_ORDER_QUERY} from '~/graphql/customer-account/CustomerOrderQuery';

const DEMO_ORDER_DETAILS = {
  id: 'gid://shopify/Order/88812',
  name: '#CRUSH-1082',
  confirmationNumber: 'CRUSH-ORD-1082',
  statusPageUrl: '#',
  fulfillmentStatus: 'FULFILLED',
  processedAt: '2026-05-12T14:32:00Z',
  fulfillments: {
    nodes: [
      {
        status: 'SUCCESS',
      },
    ],
  },
  totalTax: {
    amount: '35.00',
    currencyCode: 'USD',
  },
  totalPrice: {
    amount: '420.00',
    currencyCode: 'USD',
  },
  subtotal: {
    amount: '385.00',
    currencyCode: 'USD',
  },
  shippingAddress: {
    name: 'Elena Vance',
    formatted: ['742 Fifth Avenue', 'Suite 14B', 'New York, NY 10019', 'United States'],
    formattedArea: 'New York, United States',
  },
  discountApplications: {
    nodes: [],
  },
  lineItems: {
    nodes: [
      {
        id: 'gid://shopify/LineItem/101',
        title: 'Frill Tie Shoulder Mini Dress',
        quantity: 1,
        variantTitle: 'Midnight Noir / S',
        price: {
          amount: '385.00',
          currencyCode: 'USD',
        },
        totalDiscount: {
          amount: '0.00',
          currencyCode: 'USD',
        },
        discountAllocations: [],
        image: {
          id: 'img1',
          url: 'https://cdn.shopify.com/s/files/1/0844/4359/4861/files/4a5c9b52-89bf-4835-9201-11dd8247d95a-Max-Origin.webp?v=1793609651',
          altText: 'Frill Tie Shoulder Mini Dress',
          width: 800,
          height: 1000,
        },
      },
    ],
  },
};

export const meta: Route.MetaFunction = ({data}) => {
  return [{title: `Order ${data?.order?.name}`}];
};

export async function loader({params, context}: Route.LoaderArgs) {
  const {customerAccount, session} = context;
  const customUser = session.get('customUser') as any;
  const isDemo = process.env.NODE_ENV !== 'production' && Boolean(session.get('isDemoClient') || customUser);

  if (isDemo) {
    const customizedDemoOrder = {
      ...DEMO_ORDER_DETAILS,
      shippingAddress: {
        ...DEMO_ORDER_DETAILS.shippingAddress,
        name: customUser?.displayName || customUser?.firstName ? `${customUser.firstName} ${customUser.lastName}` : 'Elena Vance',
      },
    };
    return {
      order: customizedDemoOrder as unknown as NonNullable<OrderQuery['order']>,
      lineItems: DEMO_ORDER_DETAILS.lineItems.nodes as unknown as OrderLineItemFullFragment[],
      discountValue: null,
      discountPercentage: null,
      fulfillmentStatus: 'FULFILLED',
    };
  }

  if (!params.id) {
    return redirect('/account/orders');
  }

  const orderId = atob(params.id);
  const {data, errors}: {data: OrderQuery; errors?: Array<{message: string}>} =
    await customerAccount.query(CUSTOMER_ORDER_QUERY, {
      variables: {
        orderId,
        language: customerAccount.i18n.language,
      },
    });

  if (errors?.length || !data?.order) {
    throw new Error('Order not found');
  }

  const order = data.order!;

  // Extract line items directly from nodes array
  const lineItems = order.lineItems?.nodes ?? [];

  // Extract discount applications directly from nodes array
  const discountApplications = order.discountApplications?.nodes ?? [];

  // Get fulfillment status from first fulfillment node safely
  const fulfillmentStatus =
    order.fulfillments?.nodes?.[0]?.status ?? (order.fulfillmentStatus || 'N/A');

  // Get first discount value with proper type checking
  const firstDiscount = discountApplications[0]?.value;

  // Type guard for MoneyV2 discount
  const discountValue =
    firstDiscount?.__typename === 'MoneyV2'
      ? (firstDiscount as Extract<
          typeof firstDiscount,
          {__typename: 'MoneyV2'}
        >)
      : null;

  // Type guard for percentage discount
  const discountPercentage =
    firstDiscount?.__typename === 'PricingPercentageValue'
      ? (
          firstDiscount as Extract<
            typeof firstDiscount,
            {__typename: 'PricingPercentageValue'}
          >
        ).percentage
      : null;

  return {
    order,
    lineItems,
    discountValue,
    discountPercentage,
    fulfillmentStatus,
  };
}

export default function OrderRoute() {
  const {
    order,
    lineItems,
    discountValue,
    discountPercentage,
    fulfillmentStatus,
  } = useLoaderData<typeof loader>();
  return (
    <div className="account-order">
      <h2>Order {order.name}</h2>
      <p>Placed on {new Date(order.processedAt!).toDateString()}</p>
      {order.confirmationNumber && (
        <p>Confirmation: {order.confirmationNumber}</p>
      )}
      <br />
      <div>
        <table>
          <thead>
            <tr>
              <th scope="col">Product</th>
              <th scope="col">Price</th>
              <th scope="col">Quantity</th>
              <th scope="col">Total</th>
            </tr>
          </thead>
          <tbody>
            {lineItems.map((lineItem: OrderLineItemFullFragment, lineItemIndex: number) => (
              // eslint-disable-next-line react/no-array-index-key
              <OrderLineRow key={lineItemIndex} lineItem={lineItem} />
            ))}
          </tbody>
          <tfoot>
            {((discountValue && discountValue.amount) ||
              discountPercentage) && (
              <tr>
                <th scope="row" colSpan={3}>
                  <p>Discounts</p>
                </th>
                <th scope="row">
                  <p>Discounts</p>
                </th>
                <td>
                  {discountPercentage ? (
                    <span>-{discountPercentage}% OFF</span>
                  ) : (
                    discountValue && <Money data={discountValue!} />
                  )}
                </td>
              </tr>
            )}
            <tr>
              <th scope="row" colSpan={3}>
                <p>Subtotal</p>
              </th>
              <th scope="row">
                <p>Subtotal</p>
              </th>
              <td>
                <Money data={order.subtotal!} />
              </td>
            </tr>
            <tr>
              <th scope="row" colSpan={3}>
                Tax
              </th>
              <th scope="row">
                <p>Tax</p>
              </th>
              <td>
                <Money data={order.totalTax!} />
              </td>
            </tr>
            <tr>
              <th scope="row" colSpan={3}>
                Total
              </th>
              <th scope="row">
                <p>Total</p>
              </th>
              <td>
                <Money data={order.totalPrice!} />
              </td>
            </tr>
          </tfoot>
        </table>
        <div>
          <h3>Shipping Address</h3>
          {order?.shippingAddress ? (
            <address>
              <p>{order.shippingAddress.name}</p>
              {order.shippingAddress.formatted ? (
                <p>{order.shippingAddress.formatted}</p>
              ) : (
                ''
              )}
              {order.shippingAddress.formattedArea ? (
                <p>{order.shippingAddress.formattedArea}</p>
              ) : (
                ''
              )}
            </address>
          ) : (
            <p>No shipping address defined</p>
          )}
          <h3>Status</h3>
          <div>
            <p>{fulfillmentStatus}</p>
          </div>
        </div>
      </div>
      <br />
      <p>
        <a target="_blank" href={order.statusPageUrl} rel="noreferrer">
          View Order Status →
        </a>
      </p>
    </div>
  );
}

function OrderLineRow({lineItem}: {lineItem: OrderLineItemFullFragment}) {
  return (
    <tr key={lineItem.id}>
      <td>
        <div>
          {lineItem?.image && (
            <div>
              <Image data={lineItem.image} width={96} height={96} />
            </div>
          )}
          <div>
            <p>{lineItem.title}</p>
            <small>{lineItem.variantTitle}</small>
          </div>
        </div>
      </td>
      <td>
        <Money data={lineItem.price!} />
      </td>
      <td>{lineItem.quantity}</td>
      <td>
        <Money data={lineItem.totalDiscount!} />
      </td>
    </tr>
  );
}
