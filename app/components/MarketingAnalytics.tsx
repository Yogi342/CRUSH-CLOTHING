import {useAnalytics} from '@shopify/hydrogen';
import {useEffect, useRef} from 'react';
import {makeGA4Item, trackGA4, trackGA4PageView, type GA4Item} from '~/lib/ga4';
import {trackKlaviyoEvent} from '~/lib/klaviyo';
import {setClarityTag, trackClarityEvent} from '~/lib/clarity';
import {
  normalizeTikTokContentId,
  trackTikTokAddToCart,
} from '~/lib/tiktok';
import {trackMetaAddToCart} from '~/lib/metaPixel';

type CartIdentity = {id: string; updatedAt: string};
type Props = {initialCart: Promise<CartIdentity | null> | CartIdentity | null};

/**
 * Bridge Hydrogen's consent-aware, committed storefront events to GA4, TikTok, and Klaviyo.
 * Never treat an existing cart restored on a page load as a newly added item.
 */
export function MarketingAnalytics({initialCart}: Props) {
  const {subscribe, register, customerPrivacy} = useAnalytics();
  const {ready} = register('crush-marketing-analytics');
  const privacyRef = useRef(customerPrivacy);
  privacyRef.current = customerPrivacy;
  const initialCartRef = useRef(initialCart);
  const readyRef = useRef(ready);

  useEffect(() => {
    let active = true;
    let baseline: {id?: string; updatedAt?: string} | null = null;
    const initial = Promise.resolve(initialCartRef.current).then((cart) => {
      if (cart) baseline = {id: cart.id, updatedAt: cart.updatedAt};
    }).catch(() => {});

    subscribe('page_viewed', ({url}) => {
      if (!active) return;
      trackGA4PageView(url);
      try {
        setClarityTag('last_path', new URL(url, window.location.origin).pathname);
      } catch {
        // ignore URL parse errors
      }
      trackClarityEvent('page_view');
    });

    subscribe('cart_viewed', ({cart, shop}) => {
      if (!active || !cart?.lines?.nodes?.length) return;
      const items = cart.lines.nodes
        .map((line) => makeGA4Item(line))
        .filter((item): item is GA4Item => item !== null);
      if (items.length) {
        trackGA4(
          'view_cart',
          cart?.cost?.subtotalAmount?.currencyCode || shop?.currency,
          items,
        );
        trackClarityEvent('view_cart');
      }
    });

    subscribe('product_viewed', ({products, shop}) => {
      if (!active) return;
      const items = products.flatMap((product): GA4Item[] => {
        const itemId = normalizeTikTokContentId(product.variantId || product.id);
        const price = Number(product.price);
        if (!itemId || !Number.isFinite(price) || price < 0) return [];
        return [{
          item_id: itemId,
          item_name: product.title,
          item_brand: product.vendor || 'CRUSH CLOTHING',
          item_variant: product.variantTitle,
          item_category: product.productType,
          price,
          quantity: 1,
        }];
      });
      trackGA4('view_item', shop?.currency, items);
      if (items[0]) {
        setClarityTag('viewed_product', items[0].item_name);
        trackClarityEvent('view_item');
        trackKlaviyoEvent('Viewed Product', {
          ProductName: items[0].item_name,
          ProductID: items[0].item_id,
          Brand: items[0].item_brand,
          Price: items[0].price,
          Currency: shop?.currency || 'USD',
        });
      }
    });

    subscribe('product_added_to_cart', ({cart, currentLine, prevLine, shop}) => {
      if (!currentLine || !cart || !active) return;
      if (!prevLine && cart.id === baseline?.id && cart.updatedAt === baseline?.updatedAt) return;
      const quantity = currentLine.quantity - (prevLine?.quantity || 0);
      const item = makeGA4Item(currentLine, quantity);
      if (!item) return;
      const currency = currentLine.cost?.amountPerQuantity?.currencyCode || shop?.currency;
      trackGA4('add_to_cart', currency, [item]);
      setClarityTag('atc_product', item.item_name);
      trackClarityEvent('add_to_cart');
      trackKlaviyoEvent('Added to Cart', {
        $value: item.price * item.quantity,
        AddedItemProductName: item.item_name,
        AddedItemProductID: item.item_id,
        AddedItemPrice: item.price,
        AddedItemQuantity: item.quantity,
        Currency: currency || 'USD',
      });
      if (privacyRef.current?.marketingAllowed()) {
        trackTikTokAddToCart({
          contentId: item.item_id,
          contentName: item.item_name,
          price: item.price,
          numItems: item.quantity,
          currency,
        });
        trackMetaAddToCart({
          contentId: item.item_id,
          contentName: item.item_name,
          value: item.price,
          quantity: item.quantity,
          currency,
        });
      }
    });

    subscribe('product_removed_from_cart', ({prevLine, currentLine, shop}) => {
      if (!prevLine || !active) return;
      const item = makeGA4Item(prevLine, prevLine.quantity - (currentLine?.quantity || 0));
      if (item) trackGA4('remove_from_cart', prevLine.cost?.amountPerQuantity?.currencyCode || shop?.currency, [item]);
    });

    // Subscribe before releasing buffered Hydrogen analytics events.
    void initial.then(() => {if (active) readyRef.current();});
    return () => {active = false;};
  }, [subscribe]);

  return null;
}
