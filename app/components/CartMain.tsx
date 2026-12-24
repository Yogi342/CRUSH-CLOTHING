import {useEffect} from 'react';
import {CartForm, Money, useOptimisticCart} from '@shopify/hydrogen';
import {Link, useFetcher} from 'react-router';
import type {CartApiQueryFragment} from 'storefrontapi.generated';
import {useAside} from '~/components/Aside';
import {CartLineItem, type CartLine} from '~/components/CartLineItem';
import {CartSummary} from './CartSummary';
import {optimizeImageUrl} from '~/lib/catalog';

const FREE_SHIPPING_THRESHOLD = 75;

function FreeShippingProgressBar({
  subtotalAmount,
  currencyCode,
}: {
  subtotalAmount: number;
  currencyCode: string;
}) {
  const safeSubtotal = Number.isFinite(subtotalAmount) ? Math.max(0, subtotalAmount) : 0;
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - safeSubtotal);
  const progressPct = Math.min(100, Math.round((safeSubtotal / FREE_SHIPPING_THRESHOLD) * 100));
  const unlocked = remaining <= 0;
  const symbol = currencyCode === 'GBP' ? '£' : currencyCode === 'CAD' ? 'CA$' : '$';

  return (
    <div className="mb-3 p-3 rounded-xl bg-[var(--color-ivory)] border border-[var(--color-stone)] space-y-2">
      <div className="flex items-center justify-between gap-2 text-[11px] font-display leading-snug tracking-wide text-[var(--color-ink)]">
        {unlocked ? (
          <span className="font-semibold text-emerald-600">
            ✓ Free Shipping Unlocked! ({symbol}75+ orders ship free)
          </span>
        ) : (
          <span>
            Add <strong>{symbol}{remaining.toFixed(2)}</strong> for{' '}
            <strong>Free Shipping</strong> ($5 flat under $75)
          </span>
        )}
        <span className="text-[10px] font-semibold text-[var(--color-stone-dark)] shrink-0">
          {progressPct}%
        </span>
      </div>
      <div className="w-full h-1.5 rounded-full bg-[var(--color-stone)] overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            unlocked ? 'bg-emerald-500' : 'bg-[var(--color-ink)]'
          }`}
          style={{width: `${progressPct}%`}}
        />
      </div>
    </div>
  );
}

export type CartLayout = 'page' | 'aside';

export type CartMainProps = {
  cart: CartApiQueryFragment | null;
  layout: CartLayout;
};

export type LineItemChildrenMap = {[parentId: string]: CartLine[]};
/** Returns a map of all line items and their children. */
function getLineItemChildrenMap(lines: CartLine[]): LineItemChildrenMap {
  const children: LineItemChildrenMap = {};
  for (const line of lines) {
    if ('parentRelationship' in line && line.parentRelationship?.parent) {
      const parentId = line.parentRelationship.parent.id;
      if (!children[parentId]) children[parentId] = [];
      children[parentId].push(line);
    }
    if ('lineComponents' in line) {
      const lineChildren = getLineItemChildrenMap(line.lineComponents);
      for (const [parentId, childIds] of Object.entries(lineChildren)) {
        if (!children[parentId]) children[parentId] = [];
        children[parentId].push(...childIds);
      }
    }
  }
  return children;
}
/**
 * The main cart component that displays the cart items and summary.
 * It is used by both the /cart route and the cart aside dialog.
 */
export function CartMain({layout, cart: originalCart}: CartMainProps) {
  // The useOptimisticCart hook applies pending actions to the cart
  // so the user immediately sees feedback when they modify the cart.
  const cart = useOptimisticCart(originalCart);

  const withDiscount =
    cart &&
    Boolean(cart?.discountCodes?.filter((code) => code.applicable)?.length);
  const className = `cart-main ${layout === 'aside' ? 'cart-main--aside' : ''} ${withDiscount ? 'with-discount' : ''}`;
  const cartHasItems = Boolean(
    cart?.lines?.nodes?.length && (cart?.totalQuantity ?? cart.lines.nodes.length) > 0,
  );
  const childrenMap = getLineItemChildrenMap(cart?.lines?.nodes ?? []);

  return (
    <section
      className={className}
      aria-label={layout === 'page' ? 'Cart page' : 'Cart drawer'}
    >
      {!cartHasItems ? (
        <div className={layout === 'aside' ? 'flex-1 overflow-y-auto px-4' : ''}>
          <CartEmpty hidden={false} layout={layout} />
        </div>
      ) : (
        <div
          className={
            layout === 'aside'
              ? 'flex flex-col flex-1 min-h-0 overflow-hidden'
              : 'cart-details'
          }
        >
          <div
            className={
              layout === 'aside'
                ? 'flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 pt-4 pb-4'
                : ''
            }
          >
            {Array.isArray((cart as any)?.errors) && (cart as any).errors.length > 0 && (
              <div
                role="alert"
                className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 text-red-900 font-body text-xs"
              >
                {(cart as any).errors[0]?.message || 'Unable to update your bag. Please try again.'}
              </div>
            )}
            <FreeShippingProgressBar
              subtotalAmount={Number(cart?.cost?.subtotalAmount?.amount ?? 0)}
              currencyCode={cart?.cost?.subtotalAmount?.currencyCode || 'USD'}
            />
            <p id="cart-lines" className="sr-only">
              Line items
            </p>
            <ul className="divide-y divide-[#E7E0D6]/70 list-none p-0 m-0" aria-labelledby="cart-lines">
              {(cart?.lines?.nodes ?? []).map((line) => {
                // we do not render non-parent lines at the root of the cart
                if (
                  'parentRelationship' in line &&
                  line.parentRelationship?.parent
                ) {
                  return null;
                }
                return (
                  <CartLineItem
                    key={line.id}
                    line={line}
                    layout={layout}
                    childrenMap={childrenMap}
                  />
                );
              })}
            </ul>
            <CartUpsells cart={cart} />
          </div>
          <CartSummary cart={cart} layout={layout} />
        </div>
      )}
    </section>
  );
}

function CartEmpty({
  hidden = false,
}: {
  hidden: boolean;
  layout?: CartMainProps['layout'];
}) {
  const {close} = useAside();
  return (
    <div hidden={hidden} className="py-12 px-2 text-center">
      <p className="font-display text-xs tracking-widest uppercase text-[var(--color-ink)]/50 mb-2">
        Your Bag is Empty
      </p>
      <p className="font-body text-sm text-[var(--color-ink)]/80 max-w-xs mx-auto mb-6 leading-relaxed">
        Discover the Spring / Summer 2026 collection and explore our new sculptural silhouettes.
      </p>
      <Link
        to="/collections/all"
        onClick={close}
        prefetch="viewport"
        className="crush-btn crush-btn-primary"
      >
        Shop New Arrivals →
      </Link>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        {[
          {label: 'Dresses', to: '/collections/dresses'},
          {label: 'Sets & Co-ords', to: '/collections/sets'},
          {label: 'Best Sellers', to: '/collections/best-sellers'},
        ].map((item) => (
          <Link
            key={item.to}
            to={item.to}
            onClick={close}
            className="px-3 py-1 rounded-full border border-[#E7E0D6] bg-[#FAF8F5] text-[10px] font-display uppercase tracking-wider text-[#1C1917] no-underline hover:border-[#1C1917]"
          >
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  );
}

interface UpsellItem {
  productId: string;
  handle: string;
  title: string;
  imageUrl: string;
  altText: string;
  variantId: string;
  variantTitle: string;
  priceAmount: string;
  currencyCode: string;
}

function CartUpsells({cart}: {cart: any}) {
  const {close} = useAside();
  const fetcher = useFetcher<{items: UpsellItem[]}>();

  useEffect(() => {
    if (fetcher.state === 'idle' && !fetcher.data) {
      void fetcher.load('/api/upsells');
    }
  }, [fetcher]);

  const cartProductHandles = new Set<string>(
    (cart?.lines?.nodes || [])
      .map((l: any) => l?.merchandise?.product?.handle)
      .filter(Boolean),
  );

  const suggestions = (fetcher.data?.items || [])
    .filter((item) => !cartProductHandles.has(item.handle))
    .slice(0, 3);

  if (suggestions.length === 0) return null;

  return (
    <div className="mt-6 pt-5 border-t border-[#E7E0D6]">
      <div className="flex items-center justify-between mb-3">
        <span className="font-display text-[10px] font-bold tracking-[0.22em] uppercase text-[#78716C]">
          Complete the Look
        </span>
        <span className="font-display text-[9px] uppercase tracking-widest text-[#78716C]">
          Quick Add
        </span>
      </div>
      <div className="space-y-2.5">
        {suggestions.map((item) => (
          <div
            key={item.variantId}
            className="flex items-center gap-3 p-2 rounded-xl bg-[#FAF8F5] border border-[#E7E0D6]/80"
          >
            <Link
              to={`/products/${item.handle}`}
              onClick={close}
              className="w-12 h-16 rounded-lg overflow-hidden bg-[#F5F1EB] shrink-0 border border-[#E7E0D6]"
            >
              <img
                src={optimizeImageUrl(item.imageUrl, 160)}
                alt={item.altText}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover object-top"
              />
            </Link>
            <div className="flex-1 min-w-0">
              <Link
                to={`/products/${item.handle}`}
                onClick={close}
                className="font-display text-[11px] font-semibold uppercase tracking-wide text-[#1C1917] line-clamp-1 no-underline hover:underline"
              >
                {item.title}
              </Link>
              <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[#78716C] font-body">
                <span>
                  <Money
                    data={{
                      amount: item.priceAmount,
                      currencyCode: item.currencyCode as any,
                    }}
                  />
                </span>
                <span>·</span>
                <span className="truncate">{item.variantTitle}</span>
              </div>
            </div>
            <CartForm
              route="/cart"
              action={CartForm.ACTIONS.LinesAdd}
              inputs={{
                lines: [{merchandiseId: item.variantId, quantity: 1}],
              }}
            >
              {(addFetcher) => (
                <button
                  type="submit"
                  disabled={addFetcher.state !== 'idle'}

                  className="shrink-0 px-3 py-1.5 rounded-full bg-[#1C1917] hover:bg-neutral-800 text-white font-display text-[10px] font-semibold uppercase tracking-wider cursor-pointer border-0 transition-colors"
                >
                  {addFetcher.state !== 'idle' ? '...' : '+ Add'}
                </button>
              )}
            </CartForm>
          </div>
        ))}
      </div>
    </div>
  );
}
