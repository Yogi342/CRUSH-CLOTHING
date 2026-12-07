import type {CartLineUpdateInput} from '@shopify/hydrogen/storefront-api-types';
import type {CartLayout, LineItemChildrenMap} from '~/components/CartMain';
import {CartForm, Image, type OptimisticCartLine} from '@shopify/hydrogen';
import {useVariantUrl} from '~/lib/variants';
import {Link} from 'react-router';
import {ProductPrice} from './ProductPrice';
import {useAside} from './Aside';
import type {
  CartApiQueryFragment,
  CartLineFragment,
} from 'storefrontapi.generated';

export type CartLine = OptimisticCartLine<CartApiQueryFragment>;

/**
 * A single line item in the cart. It displays the product image, title, price.
 * It also provides controls to update the quantity or remove the line item.
 * If the line is a parent line that has child components (like warranties or gift wrapping), they are
 * rendered nested below the parent line.
 */
export function CartLineItem({
  layout,
  line,
  childrenMap,
}: {
  layout: CartLayout;
  line: CartLine;
  childrenMap: LineItemChildrenMap;
}) {
  const {id, merchandise} = line;
  const {product, title, image, selectedOptions} = merchandise;
  const lineItemUrl = useVariantUrl(product.handle, selectedOptions);
  const {close} = useAside();
  const lineItemChildren = childrenMap[id];
  const childrenLabelId = `cart-line-children-${id}`;

  return (
    <li key={id} className="cart-line">
      <div className="cart-line-inner">
        {image && (
          <Link
            prefetch="intent"
            to={lineItemUrl}
            onClick={() => {
              if (layout === 'aside') {
                close();
              }
            }}
            className="w-20 h-24 sm:w-24 sm:h-28 rounded-lg overflow-hidden bg-[#F5F1EB] border border-[#E7E0D6] shrink-0 block"
          >
            <Image
              alt={title}
              aspectRatio="4/5"
              data={image}
              height={120}
              loading="lazy"
              width={96}
              className="w-full h-full object-cover object-top"
            />
          </Link>
        )}

        <div className="flex-1 min-w-0 space-y-1">
          <Link
            prefetch="intent"
            to={lineItemUrl}
            onClick={() => {
              if (layout === 'aside') {
                close();
              }
            }}
            className="no-underline text-[#1C1917] hover:underline underline-offset-4 block"
          >
            <p className="font-serif text-sm sm:text-[15px] font-semibold text-[#1C1917] leading-snug break-words m-0">
              {product.title}
            </p>
          </Link>
          <div className="font-display text-sm font-semibold text-[#1C1917]">
            <ProductPrice price={line?.cost?.totalAmount} />
          </div>
          <ul className="flex flex-wrap gap-x-3 gap-y-0.5 list-none p-0 m-0 text-xs text-[#78716C] font-body">
            {selectedOptions.map((option) => (
              <li key={option.name} className="m-0">
                <span>
                  {option.name}: {option.value}
                </span>
              </li>
            ))}
          </ul>
          <CartLineQuantity line={line} />
        </div>
      </div>

      {lineItemChildren ? (
        <div>
          <p id={childrenLabelId} className="sr-only">
            Line items with {product.title}
          </p>
          <ul aria-labelledby={childrenLabelId} className="cart-line-children">
            {lineItemChildren.map((childLine) => (
              <CartLineItem
                childrenMap={childrenMap}
                key={childLine.id}
                line={childLine}
                layout={layout}
              />
            ))}
          </ul>
        </div>
      ) : null}
    </li>
  );
}

/**
 * Provides the controls to update the quantity of a line item in the cart.
 * These controls are disabled when the line item is new, and the server
 * hasn't yet responded that it was successfully added to the cart.
 */
function CartLineQuantity({line}: {line: CartLine}) {
  if (!line || typeof line?.quantity === 'undefined') return null;
  const {id: lineId, quantity, isOptimistic} = line;
  const prevQuantity = Number(Math.max(0, quantity - 1).toFixed(0));
  const nextQuantity = Number((quantity + 1).toFixed(0));

  return (
    <div className="cart-line-quantity flex flex-wrap items-center justify-between gap-2 pt-2">
      <div className="inline-flex items-center border border-[#E7E0D6] rounded-full bg-white px-1 py-0.5 shadow-2xs">
        <CartLineUpdateButton lines={[{id: lineId, quantity: prevQuantity}]}>
          <button
            aria-label="Decrease quantity"
            disabled={quantity <= 1 || !!isOptimistic}
            name="decrease-quantity"
            value={prevQuantity}
            className="w-9 h-9 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-sm sm:text-xs font-semibold text-neutral-700 hover:bg-[#1C1917] hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-neutral-700 cursor-pointer disabled:cursor-not-allowed transition-colors"
          >
            <span>&#8722;</span>
          </button>
        </CartLineUpdateButton>
        <span className="w-8 text-center font-display text-xs font-bold text-neutral-900 select-none">
          {quantity}
        </span>
        <CartLineUpdateButton lines={[{id: lineId, quantity: nextQuantity}]}>
          <button
            aria-label="Increase quantity"
            name="increase-quantity"
            value={nextQuantity}
            disabled={!!isOptimistic}
            className="w-9 h-9 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-sm sm:text-xs font-semibold text-neutral-700 hover:bg-[#1C1917] hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-neutral-700 cursor-pointer disabled:cursor-not-allowed transition-colors"
          >
            <span>&#43;</span>
          </button>
        </CartLineUpdateButton>
      </div>
      <CartLineRemoveButton lineIds={[lineId]} disabled={!!isOptimistic} />
    </div>
  );
}

/**
 * A button that removes a line item from the cart. It is disabled
 * when the line item is new, and the server hasn't yet responded
 * that it was successfully added to the cart.
 */
function CartLineRemoveButton({
  lineIds,
  disabled,
}: {
  lineIds: string[];
  disabled: boolean;
}) {
  return (
    <CartForm
      fetcherKey={getUpdateKey(lineIds)}
      route="/cart"
      action={CartForm.ACTIONS.LinesRemove}
      inputs={{lineIds}}
    >
      <button
        disabled={disabled}
        type="submit"
        className="font-display text-[11px] tracking-wider uppercase text-neutral-500 hover:text-rose-600 cursor-pointer disabled:opacity-40 transition-colors bg-transparent border-0 py-2 px-2.5 min-h-[36px]"
      >
        Remove
      </button>
    </CartForm>
  );
}

function CartLineUpdateButton({
  children,
  lines,
}: {
  children: React.ReactNode;
  lines: CartLineUpdateInput[];
}) {
  const lineIds = lines.map((line) => line.id);

  return (
    <CartForm
      fetcherKey={getUpdateKey(lineIds)}
      route="/cart"
      action={CartForm.ACTIONS.LinesUpdate}
      inputs={{lines}}
    >
      {children}
    </CartForm>
  );
}

/**
 * Returns a unique key for the update action. This is used to make sure actions modifying the same line
 * items are not run concurrently, but cancel each other. For example, if the user clicks "Increase quantity"
 * and "Decrease quantity" in rapid succession, the actions will cancel each other and only the last one will run.
 * @param lineIds - line ids affected by the update
 * @returns
 */
function getUpdateKey(lineIds: string[]) {
  return [CartForm.ACTIONS.LinesUpdate, ...lineIds].join('-');
}
