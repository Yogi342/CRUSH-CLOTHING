import {useState, type FormEvent} from 'react';
import {Link, useFetcher, useLoaderData} from 'react-router';
import {CartForm, Money} from '@shopify/hydrogen';
import type {Route} from './+types/gift-cards';
import {useAside} from '~/components/Aside';
import {syncKlaviyoProfile, trackKlaviyoCustomEvent} from '~/lib/otp.server';
import {validateSameOrigin} from '~/lib/security.server';
import {identifyTikTokUser} from '~/lib/tiktok';
import {buildSeoMeta} from '~/lib/seo';

export async function action({request, context}: Route.ActionArgs) {
  validateSameOrigin(request);
  const formData = await request.formData();
  const senderEmail = String(formData.get('senderEmail') ?? '').trim().toLowerCase().slice(0, 160);
  const recipientEmail = String(formData.get('recipientEmail') ?? '').trim().toLowerCase().slice(0, 160);
  const amount = Number(formData.get('amount') ?? 50);
  const message = String(formData.get('message') ?? '').trim().slice(0, 1000);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
    return {ok: false, error: 'Please provide valid sender and recipient email addresses.'};
  }
  if (!Number.isFinite(amount) || amount < 10 || amount > 1000) {
    return {ok: false, error: 'Please choose a valid gift card amount.'};
  }

  const [, tracked] = await Promise.all([
    syncKlaviyoProfile(
      {email: senderEmail, subscribe: false, source: 'CRUSH Gift Card Concierge'},
      context.env,
    ),
    trackKlaviyoCustomEvent(
      'CRUSH_GIFT_CARD_REQUEST',
      {
        email: senderEmail,
        properties: {
          recipient_email: recipientEmail,
          amount,
          personal_note: message || null,
        },
      },
      context.env,
    ),
  ]);

  if (!tracked) {
    return {
      ok: false,
      error:
        'Digital gift card concierge desk is temporarily unavailable. Please email hello@crushclothing.co directly to issue a custom gift card.',
    };
  }

  return {ok: true, amount, recipientEmail};
}

export const meta: Route.MetaFunction = ({data}) =>
  buildSeoMeta({
    title: 'CRUSH CLOTHING | Digital Gift Cards',
    description:
      'Send an instant CRUSH CLOTHING digital gift card — redeemable across all dresses, two-piece sets, and seasonal drops.',
    url: data?.origin ? `${data.origin}/gift-cards` : undefined,
    type: 'website',
  });

export async function loader({context, request}: Route.LoaderArgs) {
  const {storefront} = context;
  const origin = new URL(request.url).origin;
  let giftCardProduct: any = null;

  try {
    const res: any = await storefront.query(GIFT_CARD_QUERY, {
      cache: storefront.CacheShort(),
    });
    const nodes: any[] = res?.products?.nodes || [];
    giftCardProduct =
      nodes.find((p) => /gift[\s_-]?card/i.test(`${p.title} ${p.handle} ${p.productType}`)) ||
      null;
  } catch {
    giftCardProduct = null;
  }

  return {origin, giftCardProduct};
}

const DENOMINATIONS = [25, 50, 100, 150, 250];

export default function GiftCardsPage() {
  const {giftCardProduct} = useLoaderData<typeof loader>();
  const {open} = useAside();
  const variants: any[] = giftCardProduct?.variants?.nodes || [];

  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    variants[0]?.id || '',
  );
  const [selectedAmount, setSelectedAmount] = useState<number>(50);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [message, setMessage] = useState('');

  const conciergeFetcher = useFetcher<{
    ok?: boolean;
    error?: string;
    amount?: number;
    recipientEmail?: string;
  }>();

  const activeVariant =
    variants.find((v) => v.id === selectedVariantId) || variants[0] || null;

  const handleConciergeRequest = (e: FormEvent) => {
    e.preventDefault();
    if (!senderEmail.includes('@') || !recipientEmail.includes('@')) return;

    void identifyTikTokUser({
      email: senderEmail.trim(),
      externalId: senderEmail.trim(),
    });
    void conciergeFetcher.submit(
      {
        senderEmail: senderEmail.trim(),
        recipientEmail: recipientEmail.trim(),
        amount: String(selectedAmount),
        message: message.trim(),
      },
      {method: 'POST', action: '/gift-cards'},
    );
  };

  return (
    <div className="bg-[var(--color-ivory)] text-[var(--color-ink)] min-h-screen">
      {/* Header */}
      <section className="border-b border-[var(--color-stone)] py-14 sm:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="font-display text-[10px] font-semibold tracking-[0.28em] uppercase text-[#78716C] block">
              Atelier Gifting · Instant Digital Delivery
            </span>
            <h1 className="font-editorial font-bold text-4xl sm:text-5xl lg:text-6xl tracking-tight text-[#1C1917] m-0 leading-tight">
              CRUSH Digital Gift Card
            </h1>
            <p className="font-body text-sm sm:text-base text-neutral-600 leading-relaxed max-w-xl m-0">
              Give the freedom to choose their exact silhouette, color, and size. Valid online across all dresses, co-ord sets, evening wear, and resort edits — with no expiration fees.
            </p>
          </div>

          {/* Gift Card Visual Preview */}
          <div className="lg:col-span-5">
            <div className="aspect-[16/10] rounded-3xl bg-[#141210] text-white p-7 flex flex-col justify-between shadow-2xl border border-neutral-800 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="font-editorial text-xl tracking-[0.18em] uppercase">
                  CRUSH
                </span>
                <span className="font-display text-[10px] tracking-[0.25em] uppercase text-white/60">
                  E-Gift Card
                </span>
              </div>
              <div className="flex items-end justify-between">
                <div>
                  <span className="font-display text-[9px] uppercase tracking-[0.25em] text-white/50 block mb-1">
                    Selected Value
                  </span>
                  <span className="font-editorial text-3xl sm:text-4xl">
                    {activeVariant?.price ? (
                      <Money data={activeVariant.price} />
                    ) : (
                      `$${selectedAmount}.00`
                    )}
                  </span>
                </div>
                <span className="font-display text-[10px] uppercase tracking-widest text-white/70">
                  Never Expires
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Selector / Purchase Flow */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 bg-white rounded-3xl border border-[#E7E0D6] p-6 sm:p-8 shadow-xs space-y-6">
          {variants.length > 0 && activeVariant ? (
            <>
              <div>
                <span className="font-display text-[10px] font-bold uppercase tracking-[0.22em] text-[#78716C] block mb-3">
                  1. Choose Amount
                </span>
                <div className="flex flex-wrap gap-2.5">
                  {variants.map((v) => {
                    const isSelected = v.id === activeVariant.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVariantId(v.id)}
                        className={`px-4 py-2.5 rounded-xl font-display text-xs font-semibold uppercase tracking-wider border cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[#1C1917] text-white border-[#1C1917]'
                            : 'bg-[#FAF8F5] text-[#1C1917] border-[#E7E0D6] hover:border-[#1C1917]'
                        }`}
                      >
                        {v.title}
                      </button>
                    );
                  })}
                </div>
              </div>

              <CartForm
                route="/cart"
                action={CartForm.ACTIONS.LinesAdd}
                inputs={{lines: [{merchandiseId: activeVariant.id, quantity: 1}]}}
              >
                {(fetcher) => (
                  <button
                    type="submit"
                    disabled={fetcher.state !== 'idle'}
                    onClick={() => {
                      open('cart');
                    }}
                    className="crush-btn crush-btn-primary w-full"
                  >
                    {fetcher.state !== 'idle'
                      ? 'Adding Gift Card...'
                      : 'Add Digital Gift Card to Bag →'}
                  </button>
                )}
              </CartForm>
            </>
          ) : (
            <form onSubmit={handleConciergeRequest} className="space-y-5">
              <div>
                <span className="font-display text-[10px] font-bold uppercase tracking-[0.22em] text-[#78716C] block mb-3">
                  1. Select Gift Amount
                </span>
                <div className="flex flex-wrap gap-2.5">
                  {DENOMINATIONS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setSelectedAmount(amt)}
                      className={`px-4 py-2.5 rounded-xl font-display text-xs font-semibold uppercase tracking-wider border cursor-pointer transition-colors ${
                        selectedAmount === amt
                          ? 'bg-[#1C1917] text-white border-[#1C1917]'
                          : 'bg-[#FAF8F5] text-[#1C1917] border-[#E7E0D6] hover:border-[#1C1917]'
                      }`}
                    >
                      ${amt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="giftcard-sender-email" className="font-display text-[10px] uppercase tracking-wider text-neutral-500 block mb-1">
                    Your Email
                  </label>
                  <input
                    id="giftcard-sender-email"
                    type="email"
                    required
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E0D6] text-xs font-body"
                  />
                </div>
                <div>
                  <label htmlFor="giftcard-recipient-email" className="font-display text-[10px] uppercase tracking-wider text-neutral-500 block mb-1">
                    Recipient Email
                  </label>
                  <input
                    id="giftcard-recipient-email"
                    type="email"
                    required
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    placeholder="recipient@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E0D6] text-xs font-body"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="giftcard-note" className="font-display text-[10px] uppercase tracking-wider text-neutral-500 block mb-1">
                  Personal Note (Optional)
                </label>
                <textarea
                  id="giftcard-note"
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write a personal message for the gift card..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E0D6] text-xs font-body"
                />
              </div>

              {conciergeFetcher.data?.error && (
                <div
                  role="alert"
                  className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-body"
                >
                  {conciergeFetcher.data.error}
                </div>
              )}

              {conciergeFetcher.data?.ok ? (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-body">
                  ✓ Your ${conciergeFetcher.data.amount || selectedAmount} Digital Gift Card request for {conciergeFetcher.data.recipientEmail || recipientEmail} has been submitted to our Atelier Concierge. You can also <Link to="/contact" className="underline font-semibold text-emerald-950">message Client Care</Link> for immediate invoice issuance.
                </div>
              ) : (
                <button
                  type="submit"
                  disabled={conciergeFetcher.state !== 'idle'}
                  className="crush-btn crush-btn-primary w-full"
                >
                  {conciergeFetcher.state !== 'idle'
                    ? 'Submitting Request...'
                    : `Request $${selectedAmount} Digital Gift Card →`}
                </button>
              )}
            </form>
          )}
        </div>

        {/* How to Redeem Info */}
        <div className="lg:col-span-5 space-y-5">
          <div className="p-6 rounded-2xl bg-[#FAF8F5] border border-[#E7E0D6] space-y-3">
            <h2 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-[#1C1917] m-0">
              How Redemption Works
            </h2>
            <ul className="space-y-2.5 text-xs font-body text-neutral-600 list-disc pl-4 m-0 leading-relaxed">
              <li>Enter your unique gift card code directly in the CRUSH Bag drawer or at checkout.</li>
              <li>Use it toward a dress, co-ord set, or top. Checkout shows applicable shipping charges.</li>
              <li>Remaining balances stay active on your code for future drops.</li>
            </ul>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-[#E7E0D6] space-y-3">
            <h2 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-[#1C1917] m-0">
              Need Bulk or Bridal Gifting?
            </h2>
            <p className="font-body text-xs text-neutral-600 m-0 leading-relaxed">
              Planning bridesmaid or event gifting? Reach out to our concierge team for custom multi-card bundles.
            </p>
            <Link
              to="/contact"
              className="inline-block font-display text-[11px] font-semibold uppercase tracking-wider text-[#1C1917] underline"
            >
              Contact Client Concierge →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

const GIFT_CARD_QUERY = `#graphql
  query StorefrontGiftCardProduct($country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    products(first: 5, query: "gift") {
      nodes {
        id
        handle
        title
        productType
        variants(first: 10) {
          nodes {
            id
            title
            availableForSale
            price {
              amount
              currencyCode
            }
          }
        }
      }
    }
  }
` as const;
