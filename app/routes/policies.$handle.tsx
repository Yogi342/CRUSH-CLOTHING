import {Link, useLoaderData} from 'react-router';
import type {Route} from './+types/policies.$handle';
import {type Shop} from '@shopify/hydrogen/storefront-api-types';
import {
  ATELIER_POLICIES,
  POLICY_CANONICAL_ORDER,
  resolveAtelierPolicy,
} from '~/lib/policies';
import {buildSeoMeta} from '~/lib/seo';

type SelectedPolicies = keyof Pick<
  Shop,
  'privacyPolicy' | 'shippingPolicy' | 'termsOfService' | 'refundPolicy'
>;

export const meta: Route.MetaFunction = ({data}) => {
  const title = data?.atelierPolicy?.title || data?.shopifyPolicy?.title || 'Policy';
  const slug = data?.atelierPolicy?.slug || data?.handle;
  return buildSeoMeta({
    title: `CRUSH CLOTHING | ${title}`,
    description:
      data?.atelierPolicy?.subtitle ||
      `${title} for CRUSH CLOTHING client orders, delivery, and protections.`,
    url: data?.origin && slug ? `${data.origin}/policies/${slug}` : undefined,
  });
};

export async function loader({params, context, request}: Route.LoaderArgs) {
  if (!params.handle) {
    throw new Response('No policy handle was provided', {status: 404});
  }
  const origin = new URL(request.url).origin;

  const atelierPolicy = resolveAtelierPolicy(params.handle);
  if (atelierPolicy) {
    return {
      origin,
      handle: atelierPolicy.slug,
      atelierPolicy,
      shopifyPolicy: null,
    };
  }

  // Fallback for any custom Shopify policy handle outside the core 4 documents
  const policyName = params.handle.replace(
    /-([a-z])/g,
    (_: unknown, m1: string) => m1.toUpperCase(),
  ) as SelectedPolicies;

  try {
    const data = await context.storefront.query(POLICY_CONTENT_QUERY, {
      variables: {
        privacyPolicy: false,
        shippingPolicy: false,
        termsOfService: false,
        refundPolicy: false,
        [policyName]: true,
        language: context.storefront.i18n?.language,
      },
    });
    const policy = data.shop?.[policyName];
    if (policy) {
      return {
        origin,
        handle: params.handle,
        atelierPolicy: null,
        shopifyPolicy: policy,
      };
    }
  } catch {
    // Fall through cleanly
  }

  throw new Response('Policy not found', {status: 404});
}

export default function Policy() {
  const {atelierPolicy, shopifyPolicy} = useLoaderData<typeof loader>();

  if (!atelierPolicy && shopifyPolicy) {
    return (
      <div className="crush-policy bg-[#FAF8F5] text-[#1C1917] min-h-[75vh] py-14 sm:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            to="/policies"
            className="font-display text-xs tracking-widest uppercase text-[#78716C] hover:text-[#1C1917] no-underline mb-8 inline-block"
          >
            ← All Store Policies
          </Link>
          <span className="font-display text-[10px] font-semibold tracking-[0.25em] text-[#78716C] uppercase block mb-2">
            CRUSH CLOTHING Legal &amp; Policy
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl font-normal text-[#1C1917] m-0 mb-8 border-b border-[#E7E0D6] pb-6">
            {shopifyPolicy.title}
          </h1>
          <div
            className="font-body text-base text-[#44403C] leading-relaxed space-y-4"
            dangerouslySetInnerHTML={{__html: shopifyPolicy.body}}
          />
        </div>
      </div>
    );
  }

  if (!atelierPolicy) return null;

  const currentIdx = POLICY_CANONICAL_ORDER.indexOf(atelierPolicy.slug);
  const prevSlug =
    currentIdx > 0 ? POLICY_CANONICAL_ORDER[currentIdx - 1] : null;
  const nextSlug =
    currentIdx >= 0 && currentIdx < POLICY_CANONICAL_ORDER.length - 1
      ? POLICY_CANONICAL_ORDER[currentIdx + 1]
      : null;

  return (
    <div className="crush-policy bg-[#FAF8F5] text-[#1C1917] min-h-[80vh] py-10 sm:py-16 border-b border-[#E7E0D6]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Breadcrumb Navigation */}
        <nav
          aria-label="Policy breadcrumb"
          className="flex flex-wrap items-center justify-between gap-3 pb-6 mb-8 border-b border-[#E7E0D6]"
        >
          <div className="flex items-center gap-2 font-display text-[10px] sm:text-[11px] font-semibold tracking-[0.18em] uppercase text-[#78716C]">
            <Link to="/" className="hover:text-[#1C1917] no-underline text-[#78716C]">
              Atelier Home
            </Link>
            <span>/</span>
            <Link
              to="/policies"
              className="hover:text-[#1C1917] no-underline text-[#78716C]"
            >
              Store Policies
            </Link>
            <span>/</span>
            <span className="text-[#1C1917]">{atelierPolicy.shortTitle}</span>
          </div>

          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#E7E0D6] font-display text-[10px] font-semibold tracking-[0.16em] uppercase text-[#57534E]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
            {atelierPolicy.effectiveDate}
          </span>
        </nav>

        {/* Mobile Quick Policy Switcher */}
        <div className="flex lg:hidden items-center gap-2 overflow-x-auto pb-4 mb-6 scrollbar-none">
          {POLICY_CANONICAL_ORDER.map((slug) => {
            const item = ATELIER_POLICIES[slug];
            const isActive = item.slug === atelierPolicy.slug;
            return (
              <Link
                key={slug}
                to={`/policies/${slug}`}
                className={`shrink-0 px-3.5 py-2 rounded-full font-display text-[10px] font-bold tracking-[0.14em] uppercase no-underline transition-colors border ${
                  isActive
                    ? 'bg-[#141210] text-white border-[#141210]'
                    : 'bg-white text-[#57534E] border-[#E7E0D6] hover:border-[#1C1917]'
                }`}
              >
                {item.shortTitle}
              </Link>
            );
          })}
        </div>

        {/* Two-Column Editorial Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* LEFT SIDEBAR: Policy Switcher + Section Index + Concierge */}
          <div
            aria-label="Policy sidebar navigation"
            className="hidden lg:block lg:col-span-4 lg:sticky lg:top-28 space-y-6"
          >
            <div className="p-5 bg-white rounded-2xl border border-[#E7E0D6] shadow-xs space-y-3">
              <span className="font-display text-[10px] font-bold tracking-[0.22em] uppercase text-[#78716C] block">
                Policy Directory
              </span>
              <ul className="list-none p-0 m-0 space-y-1.5">
                {POLICY_CANONICAL_ORDER.map((slug) => {
                  const item = ATELIER_POLICIES[slug];
                  const isActive = item.slug === atelierPolicy.slug;
                  return (
                    <li key={slug}>
                      <Link
                        to={`/policies/${slug}`}
                        className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl font-body text-sm no-underline transition-all ${
                          isActive
                            ? 'bg-[#141210] text-white font-semibold'
                            : 'text-[#44403C] hover:bg-[#FAF8F5] hover:text-[#1C1917]'
                        }`}
                      >
                        <span>{item.shortTitle}</span>
                        <span className="text-xs opacity-70">→</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="p-5 bg-white rounded-2xl border border-[#E7E0D6] shadow-xs space-y-3">
              <span className="font-display text-[10px] font-bold tracking-[0.22em] uppercase text-[#78716C] block">
                On This Page
              </span>
              <nav aria-label="Policy sections" className="space-y-1.5">
                {atelierPolicy.sections.map((sec) => (
                  <a
                    key={sec.id}
                    href={`#${sec.id}`}
                    className="flex items-start gap-2.5 py-1.5 font-body text-xs text-[#57534E] hover:text-[#1C1917] no-underline transition-colors"
                  >
                    <span className="font-display text-[10px] font-bold tracking-wider text-[#A8A29E] pt-0.5 shrink-0">
                      {sec.number}
                    </span>
                    <span className="leading-snug">{sec.heading}</span>
                  </a>
                ))}
              </nav>
            </div>

            <div className="p-5 bg-[#141210] text-[#FAF8F5] rounded-2xl space-y-3">
              <span className="font-display text-[10px] font-bold tracking-[0.22em] uppercase text-[#A8A29E] block">
                Client Care Desk
              </span>
              <p className="font-body text-xs text-[#D6D3D1] leading-relaxed m-0">
                Need help initiating a return within 7 days or checking on a parcel? Contact us with your order reference.
              </p>
              <a
                href="mailto:hello@crushclothing.co"
                className="font-body text-xs font-semibold text-white underline underline-offset-4 block"
              >
                hello@crushclothing.co
              </a>
              <Link
                to="/contact"
                className="inline-flex items-center justify-center w-full py-2.5 rounded-full bg-[#FAF8F5] text-[#141210] font-display text-[10px] font-bold tracking-[0.16em] uppercase no-underline hover:bg-[#E7E0D6] transition-colors"
              >
                Contact Us Form →
              </Link>
            </div>
          </div>

          {/* RIGHT MAIN POLICY DOCUMENT */}
          <article className="lg:col-span-8 space-y-8">
            {/* Hero Summary Panel */}
            <header className="p-6 sm:p-10 bg-white rounded-2xl border border-[#E7E0D6] shadow-xs space-y-5">
              <div className="space-y-2">
                <span className="font-display text-[10px] font-bold tracking-[0.24em] uppercase text-[#78716C] block">
                  CRUSH CLOTHING · {atelierPolicy.badge}
                </span>
                <h1 className="font-serif text-3xl sm:text-5xl font-normal tracking-tight text-[#1C1917] m-0">
                  {atelierPolicy.title}
                </h1>
                <p className="font-body text-sm sm:text-base text-[#57534E] leading-relaxed m-0 pt-1">
                  {atelierPolicy.subtitle}
                </p>
              </div>

              {/* At-a-Glance Highlights Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[#EFE9DF]">
                {atelierPolicy.highlights.map((item) => (
                  <div
                    key={item.label}
                    className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#EFE9DF]"
                  >
                    <span className="font-display text-[9px] font-bold tracking-[0.14em] uppercase text-[#78716C] block">
                      {item.label}
                    </span>
                    <strong className="font-display text-sm font-bold text-[#1C1917] block mt-1">
                      {item.value}
                    </strong>
                    <span className="font-body text-[11px] text-[#78716C] block mt-0.5 leading-snug">
                      {item.note}
                    </span>
                  </div>
                ))}
              </div>
            </header>

            {/* Numbered Policy Sections */}
            <div className="space-y-5">
              {atelierPolicy.sections.map((section) => (
                <section
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-28 p-6 sm:p-8 bg-white rounded-2xl border border-[#E7E0D6] shadow-xs space-y-4"
                >
                  <div className="flex items-center gap-3 pb-3 border-b border-[#F3EEE6]">
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#FAF8F5] border border-[#E7E0D6] font-display text-[11px] font-bold text-[#1C1917] shrink-0">
                      {section.number}
                    </span>
                    <h2 className="font-serif text-xl sm:text-2xl font-normal text-[#1C1917] m-0">
                      {section.heading}
                    </h2>
                  </div>

                  {section.paragraphs && (
                    <div className="space-y-3">
                      {section.paragraphs.map((p) => (
                        <p
                          key={p.slice(0, 48)}
                          className="font-body text-sm sm:text-[15px] text-[#44403C] leading-relaxed m-0"
                        >
                          {p}
                        </p>
                      ))}
                    </div>
                  )}

                  {section.bullets && (
                    <ul className="list-none p-0 m-0 space-y-2.5 pt-1">
                      {section.bullets.map((b) => (
                        <li
                          key={b.label || b.text.slice(0, 48)}
                          className="flex items-start gap-3 p-3.5 rounded-xl bg-[#FAF8F5] border border-[#EFE9DF]"
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full bg-[#1C1917] mt-2 shrink-0"
                            aria-hidden="true"
                          />
                          <div className="font-body text-sm text-[#44403C] leading-relaxed">
                            {b.label && (
                              <strong className="text-[#1C1917] font-semibold mr-1.5">
                                {b.label}:
                              </strong>
                            )}
                            <span>{b.text}</span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}

                  {section.callout && (
                    <div
                      className={`p-5 rounded-xl border space-y-3 mt-2 ${
                        section.callout.tone === 'dark'
                          ? 'bg-[#141210] text-[#FAF8F5] border-[#141210]'
                          : section.callout.tone === 'warning'
                            ? 'bg-amber-50/70 text-[#451A03] border-amber-200'
                            : 'bg-[#FAF8F5] text-[#1C1917] border-[#E7E0D6]'
                      }`}
                    >
                      <span
                        className={`font-display text-[10px] font-bold tracking-[0.2em] uppercase block ${
                          section.callout.tone === 'dark'
                            ? 'text-[#D6D3D1]'
                            : section.callout.tone === 'warning'
                              ? 'text-amber-900'
                              : 'text-[#78716C]'
                        }`}
                      >
                        {section.callout.title}
                      </span>
                      <p
                        className={`font-body text-sm leading-relaxed m-0 ${
                          section.callout.tone === 'dark'
                            ? 'text-[#E7E5E4]'
                            : ''
                        }`}
                      >
                        {section.callout.body}
                      </p>
                      {section.callout.chips && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {section.callout.chips.map((chip) => (
                            <span
                              key={chip}
                              className="px-3 py-1 rounded-full bg-white/10 border border-white/20 font-display text-[10px] font-semibold tracking-wider uppercase text-white"
                            >
                              {chip}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </section>
              ))}
            </div>

            {/* Bottom Prev / Next Policy Navigation */}
            <footer className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
              {prevSlug ? (
                <Link
                  to={`/policies/${prevSlug}`}
                  className="p-5 bg-white rounded-2xl border border-[#E7E0D6] hover:border-[#1C1917] no-underline transition-colors group"
                >
                  <span className="font-display text-[10px] font-semibold tracking-[0.18em] uppercase text-[#78716C] block">
                    ← Previous Policy
                  </span>
                  <span className="font-serif text-lg text-[#1C1917] block mt-1 group-hover:underline">
                    {ATELIER_POLICIES[prevSlug].title}
                  </span>
                </Link>
              ) : (
                <Link
                  to="/policies"
                  className="p-5 bg-white rounded-2xl border border-[#E7E0D6] hover:border-[#1C1917] no-underline transition-colors group"
                >
                  <span className="font-display text-[10px] font-semibold tracking-[0.18em] uppercase text-[#78716C] block">
                    ← Store Overview
                  </span>
                  <span className="font-serif text-lg text-[#1C1917] block mt-1 group-hover:underline">
                    All Store Policies
                  </span>
                </Link>
              )}

              {nextSlug ? (
                <Link
                  to={`/policies/${nextSlug}`}
                  className="p-5 bg-white rounded-2xl border border-[#E7E0D6] hover:border-[#1C1917] no-underline transition-colors text-left sm:text-right group"
                >
                  <span className="font-display text-[10px] font-semibold tracking-[0.18em] uppercase text-[#78716C] block">
                    Next Policy →
                  </span>
                  <span className="font-serif text-lg text-[#1C1917] block mt-1 group-hover:underline">
                    {ATELIER_POLICIES[nextSlug].title}
                  </span>
                </Link>
              ) : (
                <Link
                  to="/collections/all"
                  className="p-5 bg-[#141210] text-white rounded-2xl border border-[#141210] hover:bg-black no-underline transition-colors text-left sm:text-right group"
                >
                  <span className="font-display text-[10px] font-semibold tracking-[0.18em] uppercase text-[#A8A29E] block">
                    Continue Exploring →
                  </span>
                  <span className="font-serif text-lg text-white block mt-1">
                    Browse Collection
                  </span>
                </Link>
              )}
            </footer>
          </article>
        </div>
      </div>
    </div>
  );
}

// Kept for custom non-standard Shopify handles if configured
const POLICY_CONTENT_QUERY = `#graphql
  fragment Policy on ShopPolicy {
    body
    handle
    id
    title
    url
  }
  query Policy(
    $country: CountryCode
    $language: LanguageCode
    $privacyPolicy: Boolean!
    $refundPolicy: Boolean!
    $shippingPolicy: Boolean!
    $termsOfService: Boolean!
  ) @inContext(language: $language, country: $country) {
    shop {
      privacyPolicy @include(if: $privacyPolicy) {
        ...Policy
      }
      shippingPolicy @include(if: $shippingPolicy) {
        ...Policy
      }
      termsOfService @include(if: $termsOfService) {
        ...Policy
      }
      refundPolicy @include(if: $refundPolicy) {
        ...Policy
      }
    }
  }
` as const;
