import {redirect, useLoaderData} from 'react-router';
import {useEffect} from 'react';
import type {Route} from './+types/account.orders.$id';
import {
  normalizeTikTokContentId,
  trackTikTokPlaceAnOrder,
  trackTikTokPurchase,
} from '~/lib/tiktok';
import {trackGA4Purchase} from '~/lib/ga4';
import {Money, Image} from '@shopify/hydrogen';
import type {
  OrderLineItemFullFragment,
  OrderQuery,
} from 'customer-accountapi.generated';
import {CUSTOMER_ORDER_QUERY} from '~/graphql/customer-account/CustomerOrderQuery';

export const meta: Route.MetaFunction = ({data}) => {
  return [{title: `Order ${data?.order?.name || ''}`}];
};

export function headers() {
  return {
    'Cache-Control': 'no-store, no-cache, must-revalidate, private, max-age=0',
    Pragma: 'no-cache',
    Expires: '0',
  };
}

export async function loader({params, context}: Route.LoaderArgs) {
  const {customerAccount, session} = context;
  const customUser = session.get('customUser') as any;
  const isDemo = Boolean(session.get('isDemoClient') || customUser);

  if (!params.id) {
    return redirect('/account/orders');
  }

  if (isDemo) {
    const rawOrders = customUser?.orders?.nodes || [];
    const matchingOrder = rawOrders.find(
      (o: any) => o.id === params.id || o.name === params.id,
    );
    if (matchingOrder) {
      return {
        order: matchingOrder as unknown as NonNullable<OrderQuery['order']>,
        lineItems: (matchingOrder.lineItems?.nodes || []) as unknown as OrderLineItemFullFragment[],
        discountValue: null,
        discountPercentage: null,
        fulfillmentStatus: matchingOrder.fulfillmentStatus || 'FULFILLED',
      };
    }
    return redirect('/account/orders');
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

  useEffect(() => {
    if (!order?.id) return;
    try {
      const storageKey = `crush_ttq_order_${order.id}`;
      if (sessionStorage.getItem(storageKey)) return;

      const params = new URLSearchParams(window.location.search);
      const processedMs = order.processedAt ? new Date(order.processedAt).getTime() : 0;
      const isRecentOrder = processedMs > 0 && Date.now() - processedMs < 15 * 60 * 1000;
      if (params.get('checkout_complete') !== '1' && !isRecentOrder) return;

      sessionStorage.setItem(storageKey, '1');
      const contents = (lineItems || []).map((li: any) => ({
        content_id:
          normalizeTikTokContentId(li?.variantId || li?.id) ||
          li?.title ||
          'order-item',
        content_type: 'product' as const,
        content_name: li?.title || 'CRUSH Item',
      }));
      const totalVal = Number((order as any)?.totalPrice?.amount ?? 0) || 0;
      const curr = (order as any)?.totalPrice?.currencyCode || 'USD';

      trackTikTokPlaceAnOrder({
        contents,
        value: totalVal,
        currency: curr,
      });
      trackTikTokPurchase({
        contents,
        value: totalVal,
        currency: curr,
      });
      trackGA4Purchase({
        transactionId: String(order.id || order.name || Date.now()),
        currency: curr,
        value: totalVal,
        items: (lineItems || []).map((li: any) => ({
          item_id: normalizeTikTokContentId(li?.variantId || li?.id) || li?.title || 'order-item',
          item_name: li?.title || 'CRUSH Item',
          item_brand: 'CRUSH CLOTHING',
          price: Number(li?.price?.amount ?? totalVal) || 0,
          quantity: Number(li?.quantity ?? 1) || 1,
        })),
      });
    } catch {
      // Ignore storage failures cleanly
    }
  }, [order, lineItems]);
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
