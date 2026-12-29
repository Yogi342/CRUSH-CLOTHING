import {useState, useEffect, useRef, type FormEvent} from 'react';
import {Form, NavLink, useFetcher, useLocation, useRouteLoaderData} from 'react-router';
import type {FooterQuery, HeaderQuery} from 'storefrontapi.generated';
import type {RootLoader} from '~/root';
import {
  identifyTikTokUser,
  trackTikTokCompleteRegistration,
} from '~/lib/tiktok';

interface FooterProps {
  footer: Promise<FooterQuery | null>;
  header: HeaderQuery;
  publicStoreDomain: string;
}

export function Footer({
  footer: _footerPromise,
  header,
  publicStoreDomain: _publicStoreDomain,
}: FooterProps) {
  const paymentSettings = header?.shop?.paymentSettings;
  const acceptedCardBrands = paymentSettings?.acceptedCardBrands ?? [];
  const supportedDigitalWallets = paymentSettings?.supportedDigitalWallets ?? [];
  const availablePaymentMethods = Array.from(
    new Set<string>([...supportedDigitalWallets, ...acceptedCardBrands]),
  );
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const lastNewsletterEmailRef = useRef('');
  const newsletterFetcher = useFetcher<{success?: string; error?: string}>();
  const location = useLocation();
  const rootData = useRouteLoaderData<RootLoader>('root');
  const availableCountries = header?.localization?.availableCountries ?? [];
  const activeCountry =
    header?.localization?.country?.isoCode ||
    rootData?.consent?.country ||
    'US';
  const currentPath = `${location.pathname}${location.search}`;

  useEffect(() => {
    if (newsletterFetcher.state !== 'idle' || !newsletterFetcher.data) return;
    if (newsletterFetcher.data.error) {
      setStatus('error');
      setErrorMessage(newsletterFetcher.data.error);
    } else if (newsletterFetcher.data.success) {
      const subscribedEmail = lastNewsletterEmailRef.current;
      if (subscribedEmail) {
        void identifyTikTokUser({
          email: subscribedEmail,
          externalId: subscribedEmail,
        }).then(() => {
          trackTikTokCompleteRegistration({
            contentId: 'inner-circle',
            contentName: 'CRUSH Inner Circle Newsletter',
            value: 0,
            currency: 'USD',
          });
        });
      }
      setStatus('success');
      setErrorMessage('');
      setEmail('');
    }
  }, [newsletterFetcher.state, newsletterFetcher.data]);

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      setStatus('error');
      setErrorMessage('Please provide a valid email address.');
      return;
    }
    if (!consent) {
      setStatus('error');
      setErrorMessage('Please consent to receiving brand communications.');
      return;
    }

    setStatus('idle');
    setErrorMessage('');
    lastNewsletterEmailRef.current = email.trim();
    void newsletterFetcher.submit(
      {intent: 'newsletter_subscribe', email},
      {method: 'POST', action: '/account'},
    );
  };

  const scrollToTop = () => {
    if (typeof window !== 'undefined') {
      window.scrollTo({top: 0, behavior: 'smooth'});
    }
  };

  return (
    <footer
      className="crush-footer bg-[#141210] text-[#FAF8F5] border-t border-[#141210] mt-20 sm:mt-24 pb-20 md:pb-0 relative overflow-hidden"
      role="contentinfo"
      aria-label="Site Footer"
    >
      {/* 1. Atelier Top Status Bar with Live Clock & Back-to-Top */}
      <div className="border-b border-[#FAF8F5]/15 py-4 bg-[#141210]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
            <AtelierClock />
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-4 sm:gap-6">
            {availableCountries.length > 1 && (
              <Form
                method="post"
                action="/locale"
                reloadDocument
                className="inline-flex items-center gap-2"
              >
                <input type="hidden" name="redirectTo" value={currentPath} />
                <label
                  htmlFor="footer-currency-select"
                  className="sr-only"
                >
                  Select country and currency
                </label>
                <select
                  id="footer-currency-select"
                  name="country"
                  key={activeCountry}
                  defaultValue={activeCountry}
                  onChange={(e) => e.currentTarget.form?.requestSubmit()}
                  aria-label="Country and currency"
                  className="bg-[#141210] text-[var(--color-ivory)] border border-[var(--color-ivory)]/25 hover:border-[var(--color-ivory)]/60 focus:border-[var(--color-ivory)] focus:outline-none rounded-none px-3 py-1.5 font-display text-[10px] tracking-[0.18em] uppercase cursor-pointer transition-colors"
                >
                  {availableCountries.map((option) => (
                    <option
                      key={option.isoCode}
                      value={option.isoCode}
                      className="bg-[#141210] text-[#FAF8F5]"
                    >
                      {option.name} ({option.currency.isoCode} {option.currency.symbol})
                    </option>
                  ))}
                </select>
                <noscript>
                  <button
                    type="submit"
                    className="border border-[var(--color-ivory)]/30 bg-[#141210] px-2.5 py-1.5 font-display text-[10px] tracking-[0.18em] uppercase text-[var(--color-ivory)]"
                  >
                    Apply
                  </button>
                </noscript>
              </Form>
            )}
            <button
              type="button"
              onClick={scrollToTop}
              className="group inline-flex items-center gap-1.5 font-display text-[11px] font-semibold tracking-[0.2em] uppercase text-[var(--color-ivory)] hover:text-[var(--color-stone)] transition-colors cursor-pointer border-none bg-transparent p-0"
              aria-label="Back to top of page"
            >
              <span>Back to Top</span>
              <span className="inline-block transform transition-transform duration-300 group-hover:-translate-y-1">
                ↑
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Architectural Brand Masthead with Official Monogram */}
      <div className="border-b border-[var(--color-ivory)]/15 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-4">
              <span className="font-display text-[11px] font-semibold tracking-[0.35em] text-[var(--color-stone)] uppercase block">
                Haute Contemporaine · United States
              </span>
              <div className="flex items-center gap-4">
                <img
                  src="/images/crush-logo-white.png"
                  alt="CRUSH CLOTHING"
                  width={220}
                  height={56}
                  className="h-10 sm:h-14 w-auto object-contain"
                />
              </div>
            </div>
            <div className="max-w-md lg:text-right">
              <p className="font-body text-sm sm:text-base text-[var(--color-stone-light)] leading-relaxed m-0">
                Sculptural silhouettes and uncompromised tailoring for the woman who moves through the world with intent.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Main 4-Column Directory Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-8">
          {/* Column 1: Collections */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="font-display text-xs font-semibold tracking-[0.25em] uppercase text-[var(--color-stone)] m-0 pb-2 border-b border-[var(--color-ivory)]/10">
              Collections
            </h3>
            <ul className="list-none p-0 m-0 space-y-3">
              {[
                {label: 'New Arrivals · SS 2026', url: '/collections/all'},
                {label: 'Dresses & Gowns', url: '/collections/dresses'},
                {label: 'Wedding Guest Dresses', url: '/collections/wedding-guest'},
                {label: 'Maxi Dresses', url: '/collections/maxi-dresses'},
                {label: 'Two-Piece Sets & Co-ords', url: '/collections/sets'},
                {label: 'Tops & Shirting', url: '/collections/tops'},
                {label: 'Denim & Bottoms', url: '/collections/bottoms'},
                {label: 'Partywear', url: '/collections/partywear'},
                {label: 'Cocktail & Party', url: '/collections/cocktail-party'},
                {
                  label: 'Interactive Size Advisor',
                  url: header?.featuredProducts?.nodes?.[0]?.handle
                    ? `/products/${header.featuredProducts.nodes[0].handle}?openSizeAdvisor=true`
                    : '/collections/all',
                },
              ].map((item) => (
                <li key={item.label}>
                  <NavLink
                    to={item.url}
                    className="group inline-flex items-center gap-2 font-body text-sm text-[var(--color-ivory)]/80 hover:text-[var(--color-ivory)] transition-colors no-underline"
                  >
                    <span className="text-[10px] text-[var(--color-stone-dark)] group-hover:text-[var(--color-ivory)] opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200">
                      →
                    </span>
                    <span className="transition-transform duration-200 group-hover:translate-x-1">
                      {item.label}
                    </span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 2: Client Care */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="font-display text-xs font-semibold tracking-[0.25em] uppercase text-[var(--color-stone)] m-0 pb-2 border-b border-[var(--color-ivory)]/10">
              Client Care
            </h3>
            <ul className="list-none p-0 m-0 space-y-3">
              {[
                {label: 'Saved Pieces (Wishlist)', url: '/wishlist'},
                {label: 'Digital Gift Cards', url: '/gift-cards'},
                {label: 'Contact Us & Concierge', url: '/contact'},
                {label: 'Shipping Rates', url: '/policies/shipping-policy'},
                {label: '7-Day Return & Refund Policy', url: '/policies/refund-policy'},
                {label: 'Terms & Conditions', url: '/policies/terms-of-service'},
                {label: 'Privacy Policy', url: '/policies/privacy-policy'},
              ].map((item) => (
                <li key={item.label}>
                  <NavLink
                    to={item.url}
                    className="group inline-flex items-center gap-2 font-body text-sm text-[var(--color-ivory)]/80 hover:text-[var(--color-ivory)] transition-colors no-underline"
                  >
                    <span className="text-[10px] text-[var(--color-stone-dark)] group-hover:text-[var(--color-ivory)] opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200">
                      →
                    </span>
                    <span className="transition-transform duration-200 group-hover:translate-x-1">
                      {item.label}
                    </span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Atelier Identity */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="font-display text-xs font-semibold tracking-[0.25em] uppercase text-[var(--color-stone)] m-0 pb-2 border-b border-[var(--color-ivory)]/10">
              The House
            </h3>
            <p className="font-body text-xs text-[var(--color-ivory)]/75 leading-relaxed m-0">
              Every garment is developed through rigorous pattern making, premium European and domestic textiles, and sculpted proportions.
            </p>
            <div className="pt-2 space-y-1">
              <span className="font-display text-[10px] tracking-widest uppercase text-[var(--color-stone-dark)] block">
                Direct Atelier Inquiries:
              </span>
              <a
                href="mailto:hello@crushclothing.co"
                className="font-body text-xs text-[var(--color-ivory)] hover:text-[var(--color-stone)] underline underline-offset-4 transition-colors block"
              >
                hello@crushclothing.co
              </a>
              <NavLink
                to="/contact"
                className="font-display text-[10px] tracking-[0.18em] uppercase text-[var(--color-stone)] hover:text-white no-underline inline-block pt-1"
              >
                Open Contact Form →
              </NavLink>
            </div>
          </div>

          {/* Column 4: Newsletter / Inner Circle */}
          <div className="lg:col-span-4 space-y-4">
            <h3 className="font-display text-xs font-semibold tracking-[0.25em] uppercase text-[var(--color-stone)] m-0 pb-2 border-b border-[var(--color-ivory)]/10">
              The Inner Circle
            </h3>
            <p className="font-body text-xs text-[var(--color-ivory)]/80 leading-relaxed m-0">
              Receive private drop notifications, seasonal lookbooks, and invitation-only previews directly to your inbox.
            </p>

            <form onSubmit={handleSubscribe} className="space-y-4 pt-2 max-w-md w-full" noValidate>
              <div className="flex items-center border border-[var(--color-ivory)]/30 focus-within:border-[var(--color-ivory)] transition-colors p-1 bg-[var(--color-ivory)]/5">
                <label htmlFor="newsletter-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="newsletter-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  required
                  className="bg-transparent text-[var(--color-ivory)] placeholder:text-[var(--color-ivory)]/40 font-body text-xs sm:text-sm w-full outline-none px-3 py-2 border-none"
                />
                <button
                  type="submit"
                  disabled={newsletterFetcher.state !== 'idle'}
                  className="crush-btn crush-btn-light-primary px-5 py-2.5 shrink-0 disabled:opacity-60"
                >
                  {newsletterFetcher.state !== 'idle' ? 'Joining...' : 'Join'}
                </button>
              </div>

              <div className="flex items-start gap-2.5">
                <input
                  id="newsletter-consent"
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 accent-[var(--color-ivory)] cursor-pointer"
                />
                <label
                  htmlFor="newsletter-consent"
                  className="font-body text-[11px] text-[var(--color-ivory)]/65 leading-tight cursor-pointer"
                >
                  I consent to receive seasonal CRUSH announcements and agree to the Terms & Privacy Policy.
                </label>
              </div>

              {status === 'error' && (
                <p role="alert" className="text-xs text-[#E8736B] m-0 font-body">
                  {errorMessage}
                </p>
              )}

              {status === 'success' && (
                <div role="status" className="p-3 bg-[var(--color-ivory)]/10 border border-[var(--color-stone)]/30 text-xs text-[var(--color-stone)] m-0 font-body">
                  ✓ Welcome to the CRUSH Inner Circle.
                </div>
              )}
            </form>
          </div>
        </div>

        {/* 4. Live Store Payment Method Icons */}
        <div className="border-t border-[var(--color-ivory)]/15 mt-16 pt-8 flex flex-col md:flex-row items-center justify-between gap-6">
          {availablePaymentMethods.length > 0 ? (
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 text-[var(--color-stone-dark)]">
              <span className="font-display text-[10px] tracking-[0.2em] uppercase text-[var(--color-stone-dark)]">
                Accepted Payment Methods:
              </span>
              <ul
                className="flex flex-wrap items-center gap-2 list-none p-0 m-0"
                aria-label="Accepted payment methods"
              >
                {availablePaymentMethods.map((method) => (
                  <li key={method} className="m-0">
                    <PaymentMethodIcon method={method} />
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div />
          )}

          <p className="font-display text-[10px] tracking-[0.2em] uppercase text-[var(--color-stone-dark)] m-0">
            Designed for the Unapologetic Silhouette
          </p>
        </div>

        {/* 5. Bottom Copyright & Compliance */}
        <div className="border-t border-[var(--color-ivory)]/10 mt-6 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <p className="font-body text-xs text-[var(--color-ivory)]/50 m-0">
            © {new Date().getFullYear()} CRUSH CLOTHING LLC. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <NavLink
              to="/contact"
              className="font-body text-xs text-[var(--color-ivory)]/50 hover:text-[var(--color-ivory)] transition-colors no-underline"
            >
              Contact Us
            </NavLink>
            <NavLink
              to="/policies/privacy-policy"
              className="font-body text-xs text-[var(--color-ivory)]/50 hover:text-[var(--color-ivory)] transition-colors no-underline"
            >
              Privacy Policy
            </NavLink>
            <NavLink
              to="/policies/terms-of-service"
              className="font-body text-xs text-[var(--color-ivory)]/50 hover:text-[var(--color-ivory)] transition-colors no-underline"
            >
              Terms of Service
            </NavLink>
            <NavLink
              to="/policies/refund-policy"
              className="font-body text-xs text-[var(--color-ivory)]/50 hover:text-[var(--color-ivory)] transition-colors no-underline"
            >
              Refund Policy
            </NavLink>
          </div>
        </div>
      </div>
    </footer>
  );
}

const PAYMENT_LABELS: Record<string, string> = {
  VISA: 'Visa',
  MASTERCARD: 'Mastercard',
  AMERICAN_EXPRESS: 'American Express',
  DISCOVER: 'Discover',
  DINERS_CLUB: 'Diners Club',
  JCB: 'JCB',
  SHOPIFY_PAY: 'Shop Pay',
  APPLE_PAY: 'Apple Pay',
  GOOGLE_PAY: 'Google Pay',
  ANDROID_PAY: 'Google Pay',
};

function PaymentMethodIcon({method}: {method: string}) {
  const label = PAYMENT_LABELS[method] || method.replace(/_/g, ' ');
  const baseClass =
    'crush-svg-allow-large w-[38px] h-[24px] shrink-0 rounded-[4px] border border-white/15 shadow-xs block';

  switch (method) {
    case 'VISA':
      return (
        <svg className={baseClass} viewBox="0 0 38 24" role="img" aria-label={label}>
          <rect width="38" height="24" rx="4" fill="#FFFFFF" />
          <path
            d="M16.1 15.8h-2.1l1.3-8h2.1l-1.3 8zm8.6-7.8c-.4-.2-1.1-.3-1.9-.3-2.1 0-3.6 1.1-3.6 2.7 0 1.2 1.1 1.8 1.9 2.2.8.4 1.1.7 1.1 1 0 .6-.7.8-1.3.8-.9 0-1.4-.1-2.1-.4l-.3-.1-.3 1.8c.5.2 1.5.4 2.5.4 2.2 0 3.7-1.1 3.7-2.8 0-.9-.6-1.6-1.8-2.2-.8-.4-1.2-.6-1.2-1 0-.4.4-.7 1.2-.7.7 0 1.2.1 1.6.3l.2.1.3-1.8zm5.2-.2h-1.6c-.5 0-.9.1-1.1.7l-3.1 7.3h2.2l.4-1.2h2.7l.3 1.2h1.9l-1.7-8zm-2.5 5.1c.2-.5.8-2.2.8-2.2l.5 2.2h-1.3zm-14-5.1l-2.1 5.5-.2-1.1c-.4-1.3-1.6-2.7-2.9-3.4l1.9 7h2.2l3.3-8h-2.2z"
            fill="#1A1F71"
          />
          <path d="M9.6 7.8H6.2l-.1.2c2.6.7 4.4 2.3 5.1 4.2l-.7-3.7c-.1-.5-.5-.7-.9-.7z" fill="#F79E1B" />
        </svg>
      );
    case 'MASTERCARD':
      return (
        <svg className={baseClass} viewBox="0 0 38 24" role="img" aria-label={label}>
          <rect width="38" height="24" rx="4" fill="#1F2937" />
          <circle cx="15" cy="12" r="6" fill="#EB001B" />
          <circle cx="23" cy="12" r="6" fill="#F79E1B" />
          <path
            d="M19 7.3a6 6 0 000 9.4 6 6 0 000-9.4z"
            fill="#FF5F00"
          />
        </svg>
      );
    case 'AMERICAN_EXPRESS':
      return (
        <svg className={baseClass} viewBox="0 0 38 24" role="img" aria-label={label}>
          <rect width="38" height="24" rx="4" fill="#006FCF" />
          <text
            x="19"
            y="14.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="7"
            fontWeight="700"
            fontFamily="system-ui, sans-serif"
            letterSpacing="0.5"
          >
            AMEX
          </text>
        </svg>
      );
    case 'DISCOVER':
      return (
        <svg className={baseClass} viewBox="0 0 38 24" role="img" aria-label={label}>
          <rect width="38" height="24" rx="4" fill="#FFFFFF" />
          <path d="M0 19h38v1a4 4 0 01-4 4H4a4 4 0 01-4-4v-1z" fill="#FF6000" />
          <circle cx="21.5" cy="11.5" r="3" fill="#FF6000" />
          <text
            x="14"
            y="13.5"
            textAnchor="middle"
            fill="#111827"
            fontSize="5.2"
            fontWeight="700"
            fontFamily="system-ui, sans-serif"
          >
            DISC
          </text>
          <text
            x="29.5"
            y="13.5"
            textAnchor="middle"
            fill="#111827"
            fontSize="5.2"
            fontWeight="700"
            fontFamily="system-ui, sans-serif"
          >
            VER
          </text>
        </svg>
      );
    case 'DINERS_CLUB':
      return (
        <svg className={baseClass} viewBox="0 0 38 24" role="img" aria-label={label}>
          <rect width="38" height="24" rx="4" fill="#FFFFFF" />
          <circle cx="19" cy="12" r="7" fill="none" stroke="#0079BE" strokeWidth="1.6" />
          <path d="M17.2 8.2v7.6M20.8 8.2v7.6" stroke="#0079BE" strokeWidth="1.6" />
        </svg>
      );
    case 'JCB':
      return (
        <svg className={baseClass} viewBox="0 0 38 24" role="img" aria-label={label}>
          <rect width="38" height="24" rx="4" fill="#FFFFFF" />
          <rect x="6" y="4" width="8" height="16" rx="2" fill="#0E4C96" />
          <rect x="15" y="4" width="8" height="16" rx="2" fill="#D92027" />
          <rect x="24" y="4" width="8" height="16" rx="2" fill="#007B40" />
          <text
            x="19"
            y="14"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="6"
            fontWeight="700"
            fontFamily="system-ui, sans-serif"
          >
            JCB
          </text>
        </svg>
      );
    case 'SHOPIFY_PAY':
      return (
        <svg className={baseClass} viewBox="0 0 38 24" role="img" aria-label={label}>
          <rect width="38" height="24" rx="4" fill="#5A31F4" />
          <text
            x="19"
            y="14.2"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="6.8"
            fontWeight="700"
            fontFamily="system-ui, sans-serif"
          >
            shop
          </text>
        </svg>
      );
    case 'APPLE_PAY':
      return (
        <svg className={baseClass} viewBox="0 0 38 24" role="img" aria-label={label}>
          <rect width="38" height="24" rx="4" fill="#FFFFFF" />
          <path
            d="M12.2 8.6c.4-.5.6-1.1.5-1.7-.6 0-1.2.4-1.6.8-.3.4-.6 1-.5 1.6.6.1 1.2-.2 1.6-.7zm.5.9c-.9-.1-1.6.5-2 .5s-1.1-.5-1.8-.5c-.9 0-1.7.5-2.2 1.3-.9 1.6-.2 4 .7 5.3.4.6 1 1.4 1.7 1.3.7 0 .9-.4 1.7-.4.8 0 1 .4 1.7.4.7 0 1.2-.7 1.6-1.3.5-.7.7-1.4.7-1.5 0 0-1.4-.5-1.4-2.1 0-1.3 1.1-1.9 1.1-2-.6-.9-1.5-1-1.8-1.1z"
            fill="#111827"
          />
          <text
            x="24.5"
            y="14.5"
            textAnchor="middle"
            fill="#111827"
            fontSize="7.2"
            fontWeight="600"
            fontFamily="system-ui, sans-serif"
          >
            Pay
          </text>
        </svg>
      );
    case 'GOOGLE_PAY':
    case 'ANDROID_PAY':
      return (
        <svg className={baseClass} viewBox="0 0 38 24" role="img" aria-label={label}>
          <rect width="38" height="24" rx="4" fill="#FFFFFF" />
          <circle cx="11.5" cy="12" r="3.4" fill="none" stroke="#4285F4" strokeWidth="1.6" />
          <path d="M11.5 12h3.2" stroke="#4285F4" strokeWidth="1.5" />
          <path d="M9.1 9.5A3.4 3.4 0 0114 9.5" fill="none" stroke="#EA4335" strokeWidth="1.6" />
          <path d="M9.1 14.5A3.4 3.4 0 019.1 9.5" fill="none" stroke="#FBBC05" strokeWidth="1.6" />
          <path d="M14 14.5a3.4 3.4 0 01-4.9 0" fill="none" stroke="#34A853" strokeWidth="1.6" />
          <text
            x="24.8"
            y="14.4"
            textAnchor="middle"
            fill="#3C4043"
            fontSize="7"
            fontWeight="600"
            fontFamily="system-ui, sans-serif"
          >
            Pay
          </text>
        </svg>
      );
    default:
      return (
        <span
          className="inline-flex items-center justify-center px-2 h-[24px] rounded-[4px] border border-white/20 text-[9px] font-display tracking-wider uppercase text-white/80 bg-white/10"
          title={label}
        >
          {label}
        </span>
      );
  }
}

function AtelierClock() {
  const [studioTime, setStudioTime] = useState('');

  useEffect(() => {
    const updateTime = () => {
      try {
        const now = new Date();
        const timeStr = now.toLocaleTimeString('en-US', {
          timeZone: 'America/New_York',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
          timeZoneName: 'short',
        });
        setStudioTime(timeStr);
      } catch {
        setStudioTime('12:00 PM EST');
      }
    };
    updateTime();
    const interval = setInterval(updateTime, 60_000);
    return () => clearInterval(interval);
  }, []);

  return (
    <p className="font-display text-[10px] sm:text-xs tracking-[0.2em] uppercase text-[var(--color-stone)] m-0">
      NYC Atelier · {studioTime || 'Live Online'} • Global Concierge
    </p>
  );
}
