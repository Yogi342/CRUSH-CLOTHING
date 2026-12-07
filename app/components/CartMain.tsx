import {useOptimisticCart} from '@shopify/hydrogen';
import {Link} from 'react-router';
import type {CartApiQueryFragment} from 'storefrontapi.generated';
import {useAside} from '~/components/Aside';
import {CartLineItem, type CartLine} from '~/components/CartLineItem';
import {CartSummary} from './CartSummary';
import {FreeShippingMeter} from './FreeShippingMeter';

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
            <FreeShippingMeter subtotalAmount={cart?.cost?.subtotalAmount?.amount} />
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
    </div>
  );
}
