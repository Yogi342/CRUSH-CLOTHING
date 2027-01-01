import type {CartApiQueryFragment} from 'storefrontapi.generated';
import type {CartLayout} from '~/components/CartMain';
import {CartForm, Money, useAnalytics, type OptimisticCart} from '@shopify/hydrogen';
import {useEffect, useId, useRef, useState} from 'react';
import {useFetcher} from 'react-router';
import {BestiePassNotice} from '~/components/BestiePassModal';
import {FirstOrderOffer} from '~/components/FirstOrderOffer';
import {
  normalizeTikTokContentId,
  trackTikTokInitiateCheckout,
} from '~/lib/tiktok';
import {trackMetaInitiateCheckout} from '~/lib/metaPixel';
import {makeGA4Item, trackGA4, type GA4Item} from '~/lib/ga4';
import {trackKlaviyoEvent} from '~/lib/klaviyo';
import {trackClarityEvent} from '~/lib/clarity';

type CartSummaryProps = {
  cart: OptimisticCart<CartApiQueryFragment | null>;
  layout: CartLayout;
};

export function CartSummary({cart, layout}: CartSummaryProps) {
  const className =
    layout === 'page' ? 'cart-summary-page' : 'cart-summary-aside';
  const summaryId = useId();
  const discountsHeadingId = useId();
  const discountCodeInputId = useId();
  const giftCardHeadingId = useId();
  const giftCardInputId = useId();

  const hasAppliedCode = Boolean(
    cart?.discountCodes?.some((d) => d.applicable) ||
      (cart?.appliedGiftCards && cart.appliedGiftCards.length > 0),
  );
  const [showPromoInputs, setShowPromoInputs] = useState(
    layout === 'page' || hasAppliedCode,
  );

  useEffect(() => {
    if (hasAppliedCode) {
      setShowPromoInputs(true);
    }
  }, [hasAppliedCode]);

  return (
    <div aria-labelledby={summaryId} className={className}>
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <h4
            id={summaryId}
            className="font-display text-[11px] font-bold tracking-[0.2em] uppercase text-[#78716C] m-0"
          >
            Order Summary
          </h4>
          {layout === 'aside' && (
            <button
              type="button"
              onClick={() => setShowPromoInputs((prev) => !prev)}
              aria-expanded={showPromoInputs}
              className="font-display text-[10px] font-semibold tracking-wider uppercase text-[#1C1917] underline underline-offset-4 bg-transparent border-0 p-0 cursor-pointer hover:opacity-75 transition-opacity"
            >
              {showPromoInputs ? 'Hide Promo / Gift Card' : '+ Promo / Gift Card'}
            </button>
          )}
        </div>

        <dl role="group" className="cart-subtotal py-1 border-b border-[#E7E0D6]/70">
          <dt className="font-display text-xs font-semibold tracking-[0.14em] uppercase text-[#57534E]">
            Subtotal
          </dt>
          <dd className="font-display text-lg font-bold text-[#1C1917] m-0">
            {cart?.cost?.subtotalAmount?.amount ? (
              <Money data={cart?.cost?.subtotalAmount} />
            ) : (
              '-'
            )}
          </dd>
        </dl>

        <dl role="group" className="cart-subtotal py-1 border-b border-[#E7E0D6]/70">
          <dt className="font-display text-[11px] font-semibold tracking-[0.12em] uppercase text-[#78716C]">
            Standard Shipping
          </dt>
          <dd className="font-display text-xs font-bold tracking-wider uppercase text-[#1C1917] m-0">
            Calculated at checkout
          </dd>
        </dl>

        {showPromoInputs && (
          <div className="space-y-2 pt-0.5">
            <CartDiscounts
              discountCodes={cart?.discountCodes}
              discountsHeadingId={discountsHeadingId}
              discountCodeInputId={discountCodeInputId}
            />
            <CartGiftCard
              giftCardCodes={cart?.appliedGiftCards}
              giftCardHeadingId={giftCardHeadingId}
              giftCardInputId={giftCardInputId}
            />
          </div>
        )}

        <CartCheckoutActions checkoutUrl={cart?.checkoutUrl} cart={cart} />
      </div>
    </div>
  );
}

function CartCheckoutActions({
  checkoutUrl,
  cart,
}: {
  checkoutUrl?: string;
  cart?: OptimisticCart<CartApiQueryFragment | null>;
}) {
  const {canTrack, customerPrivacy} = useAnalytics();
  if (!checkoutUrl) {
    return (
      <div className="pt-1">
        <button
          type="button"
          disabled
          className="w-full min-h-[48px] rounded-full flex items-center justify-center py-3.5 bg-[#1C1917]/40 text-white font-display text-xs font-semibold tracking-[0.18em] uppercase text-center cursor-not-allowed border-0"
        >
          Preparing Checkout…
        </button>
      </div>
    );
  }

  const handleInitiateCheckout = () => {
    const lines = cart?.lines?.nodes || [];
    const contents = lines.map((line: any) => ({
      content_id:
        normalizeTikTokContentId(line?.merchandise?.id) ||
        line?.merchandise?.product?.title ||
        'item',
      content_type: 'product' as const,
      content_name: line?.merchandise?.product?.title || 'CRUSH Item',
      price: Number(line?.cost?.amountPerQuantity?.amount ?? 0) || 0,
      num_items: line.quantity,
    }));
    const currency = cart?.cost?.subtotalAmount?.currencyCode;
    const ga4Items = lines.map((line) => makeGA4Item(line)).filter((item): item is GA4Item => item !== null);
    if (canTrack()) trackGA4('begin_checkout', currency, ga4Items);
    trackClarityEvent('begin_checkout');
    trackKlaviyoEvent('Started Checkout', {
      $value: Number(cart?.cost?.subtotalAmount?.amount ?? 0) || 0,
      Currency: currency || 'USD',
      ItemNames: ga4Items.map((i) => i.item_name),
      Items: ga4Items,
      CheckoutURL: checkoutUrl,
    });
    if (customerPrivacy?.marketingAllowed() && contents.length) {
      trackTikTokInitiateCheckout({contents, value: cart?.cost?.subtotalAmount?.amount, currency});
      trackMetaInitiateCheckout({
        contents: contents.map((c) => ({
          id: c.content_id,
          quantity: c.num_items,
          item_price: c.price,
        })),
        numItems: contents.reduce((sum, c) => sum + (c.num_items || 1), 0),
        value: Number(cart?.cost?.subtotalAmount?.amount ?? 0) || 0,
        currency: currency || 'USD',
      });
    }
  };

  let resolvedCheckoutUrl = checkoutUrl;
  try {
    const parsed = new URL(checkoutUrl);
    if (parsed.hostname.endsWith('.myshopify.com')) {
      parsed.hostname = 'checkout.crushclothing.co';
      resolvedCheckoutUrl = parsed.toString();
    }
  } catch {
    // keep original checkoutUrl if relative or unparseable
  }

  return (
    <div className="pt-1 space-y-2">
      <a
        href={resolvedCheckoutUrl}
        target="_self"
        onClick={handleInitiateCheckout}
        className="crush-btn crush-btn-primary w-full min-h-[48px] py-3.5 group inline-flex items-center justify-center gap-2 no-underline"
      >
        <span>Proceed to Checkout</span>
        <span className="group-hover-arrow">→</span>
      </a>
      <FirstOrderOffer />
      <BestiePassNotice variant="cart" />
      <p className="text-[10px] font-body text-center text-[#78716C] m-0">
        Encrypted Shopify Checkout · Tracked shipping &amp; 7-day returns.
      </p>
      <p className="text-[10px] font-body text-center text-[#78716C] m-0">
        Shipping &amp; taxes are calculated at checkout based on address and weight.
      </p>
    </div>
  );
}

function CartDiscounts({
  discountCodes,
  discountsHeadingId,
  discountCodeInputId,
}: {
  discountCodes?: CartApiQueryFragment['discountCodes'];
  discountsHeadingId: string;
  discountCodeInputId: string;
}) {
  const codes: string[] =
    discountCodes
      ?.filter((discount) => discount.applicable)
      ?.map(({code}) => code) || [];
  const inapplicableCodes: string[] =
    discountCodes
      ?.filter((discount) => !discount.applicable)
      ?.map(({code}) => code) || [];

  return (
    <section aria-label="Discounts">
      {inapplicableCodes.length > 0 && (
        <p role="alert" className="text-[11px] font-body text-rose-600 m-0 pb-1">
          Code &ldquo;{inapplicableCodes.join(', ')}&rdquo; is invalid or does not meet order requirements.
        </p>
      )}
      {/* Have existing discount, display it with a remove option */}
      <dl hidden={!codes.length}>
        <div>
          <dt id={discountsHeadingId}>Discounts</dt>
          <UpdateDiscountForm>
            <div
              className="cart-discount"
              role="group"
              aria-labelledby={discountsHeadingId}
            >
              <code>{codes?.join(', ')}</code>
              &nbsp;
              <button
                type="submit"
                aria-label="Remove discount"
                className="font-display text-[10px] tracking-wider uppercase text-neutral-400 hover:text-rose-600 cursor-pointer transition-colors bg-transparent border-0 p-0 ml-2"
              >
                Remove
              </button>
            </div>
          </UpdateDiscountForm>
        </div>
      </dl>

      {/* Show an input to apply a discount */}
      <UpdateDiscountForm discountCodes={codes}>
        <div className="flex items-center gap-2 pt-2">
          <label htmlFor={discountCodeInputId} className="sr-only">
            Discount code
          </label>
          <input
            id={discountCodeInputId}
            type="text"
            name="discountCode"
            placeholder="Discount code"
            className="min-w-0 rounded-full border border-neutral-300 px-3.5 py-2 text-xs font-body outline-none focus:border-neutral-900 bg-white grow"
          />
          <button
            type="submit"
            aria-label="Apply discount code"
            className="px-4 py-1.5 rounded-full bg-neutral-900 hover:bg-neutral-800 hover:shadow-sm active:scale-95 text-white font-display text-[11px] font-semibold tracking-wider uppercase cursor-pointer transition-all shadow-xs active:scale-95 shrink-0"
          >
            Apply
          </button>
        </div>
      </UpdateDiscountForm>
    </section>
  );
}

function UpdateDiscountForm({
  discountCodes,
  children,
}: {
  discountCodes?: string[];
  children: React.ReactNode;
}) {
  return (
    <CartForm
      route="/cart"
      action={CartForm.ACTIONS.DiscountCodesUpdate}
      inputs={{
        discountCodes: discountCodes || [],
      }}
    >
      {children}
    </CartForm>
  );
}

function CartGiftCard({
  giftCardCodes,
  giftCardHeadingId,
  giftCardInputId,
}: {
  giftCardCodes: CartApiQueryFragment['appliedGiftCards'] | undefined;
  giftCardHeadingId: string;
  giftCardInputId: string;
}) {
  const giftCardCodeInput = useRef<HTMLInputElement>(null);
  const removeButtonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const previousCardIdsRef = useRef<string[]>([]);
  const giftCardAddFetcher = useFetcher({key: 'gift-card-add'});
  const [removedCardIndex, setRemovedCardIndex] = useState<number | null>(null);

  useEffect(() => {
    if (giftCardAddFetcher.data) {
      if (giftCardCodeInput.current !== null) {
        giftCardCodeInput.current.value = '';
      }
    }
  }, [giftCardAddFetcher.data]);

  useEffect(() => {
    const currentCardIds = giftCardCodes?.map((card) => card.id) || [];

    if (removedCardIndex !== null && giftCardCodes) {
      const focusTargetIndex = Math.min(
        removedCardIndex,
        giftCardCodes.length - 1,
      );
      const focusTargetCard = giftCardCodes[focusTargetIndex];
      const focusButton = focusTargetCard
        ? removeButtonRefs.current.get(focusTargetCard.id)
        : null;

      if (focusButton) {
        focusButton.focus();
      } else if (giftCardCodeInput.current) {
        giftCardCodeInput.current.focus();
      }

      setRemovedCardIndex(null);
    }

    previousCardIdsRef.current = currentCardIds;
  }, [giftCardCodes, removedCardIndex]);

  const handleRemoveClick = (cardId: string) => {
    const index = previousCardIdsRef.current.indexOf(cardId);
    if (index !== -1) {
      setRemovedCardIndex(index);
    }
  };

  return (
    <section aria-label="Gift cards">
      {giftCardCodes && giftCardCodes.length > 0 && (
        <dl>
          <dt id={giftCardHeadingId}>Applied Gift Card(s)</dt>
          {giftCardCodes.map((giftCard) => (
            <dd key={giftCard.id} className="cart-discount">
              <RemoveGiftCardForm
                giftCardId={giftCard.id}
                lastCharacters={giftCard.lastCharacters}
                onRemoveClick={() => handleRemoveClick(giftCard.id)}
                buttonRef={(el: HTMLButtonElement | null) => {
                  if (el) {
                    removeButtonRefs.current.set(giftCard.id, el);
                  } else {
                    removeButtonRefs.current.delete(giftCard.id);
                  }
                }}
              >
                <code>***{giftCard.lastCharacters}</code>
                &nbsp;
                <Money data={giftCard.amountUsed} />
              </RemoveGiftCardForm>
            </dd>
          ))}
        </dl>
      )}

      <AddGiftCardForm fetcherKey="gift-card-add">
        <div className="flex items-center gap-2 pt-2">
          <label htmlFor={giftCardInputId} className="sr-only">
            Gift card code
          </label>
          <input
            id={giftCardInputId}
            type="text"
            name="giftCardCode"
            placeholder="Gift card code"
            ref={giftCardCodeInput}
            className="min-w-0 rounded-full border border-neutral-300 px-3.5 py-2 text-xs font-body outline-none focus:border-neutral-900 bg-white grow"
          />
          <button
            type="submit"
            disabled={giftCardAddFetcher.state !== 'idle'}
            aria-label="Apply gift card code"

            className="px-4 py-1.5 rounded-full bg-neutral-900 hover:bg-neutral-800 hover:shadow-sm active:scale-95 text-white font-display text-[11px] font-semibold tracking-wider uppercase cursor-pointer transition-all shadow-xs active:scale-95 shrink-0 disabled:opacity-40"
          >
            Apply
          </button>
        </div>
      </AddGiftCardForm>
    </section>
  );
}

function AddGiftCardForm({
  fetcherKey,
  children,
}: {
  fetcherKey?: string;
  children: React.ReactNode;
}) {
  return (
    <CartForm
      fetcherKey={fetcherKey}
      route="/cart"
      action={CartForm.ACTIONS.GiftCardCodesAdd}
    >
      {children}
    </CartForm>
  );
}

function RemoveGiftCardForm({
  giftCardId,
  lastCharacters,
  children,
  onRemoveClick,
  buttonRef,
}: {
  giftCardId: string;
  lastCharacters: string;
  children: React.ReactNode;
  onRemoveClick?: () => void;
  buttonRef?: (el: HTMLButtonElement | null) => void;
}) {
  return (
    <CartForm
      route="/cart"
      action={CartForm.ACTIONS.GiftCardCodesRemove}
      inputs={{
        giftCardCodes: [giftCardId],
      }}
    >
      {children}
      &nbsp;
      <button
        type="submit"
        aria-label={`Remove gift card ending in ${lastCharacters}`}
        onClick={onRemoveClick}
        ref={buttonRef}
      >
        Remove
      </button>
    </CartForm>
  );
}
