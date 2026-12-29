import {Link, useLoaderData} from 'react-router';
import type {Route} from './+types/policies._index';
import {
  ATELIER_POLICIES,
  POLICY_CANONICAL_ORDER,
  type AtelierPolicyDocument,
} from '~/lib/policies';
import {buildSeoMeta} from '~/lib/seo';

export const meta: Route.MetaFunction = ({data}) =>
  buildSeoMeta({
    title: 'CRUSH CLOTHING | Store Policies & Legal',
    description:
      'Official CRUSH CLOTHING Refund & Return Policy, Shipping Policy, Terms & Conditions, and Privacy Policy.',
    url: data?.origin ? `${data.origin}/policies` : undefined,
  });

export async function loader({request}: Route.LoaderArgs) {
  const documents: AtelierPolicyDocument[] = POLICY_CANONICAL_ORDER.map(
    (slug) => ATELIER_POLICIES[slug],
  );
  return {documents, origin: new URL(request.url).origin};
}

export default function Policies() {
  const {documents} = useLoaderData<typeof loader>();

  return (
    <div className="crush-policies-page bg-[#FAF8F5] text-[#1C1917] min-h-[80vh] py-12 sm:py-20 border-b border-[#E7E0D6]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Top Hero Header */}
        <header className="border-b border-[#E7E0D6] pb-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/"
              className="font-display text-[11px] font-semibold tracking-[0.2em] uppercase text-[#78716C] hover:text-[#1C1917] no-underline transition-colors inline-flex items-center gap-2"
            >
              <span>←</span>
              <span>Return to Atelier</span>
            </Link>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#E7E0D6] font-display text-[10px] font-semibold tracking-[0.18em] uppercase text-[#78716C]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              Effective December 2026
            </span>
          </div>

          <div className="pt-2 space-y-3">
            <span className="font-display text-[10px] font-bold tracking-[0.28em] text-[#78716C] uppercase block">
              CRUSH CLOTHING · Client Care & Legal Standards
            </span>
            <h1 className="font-serif text-3xl sm:text-5xl font-normal tracking-tight text-[#1C1917] m-0">
              Store Policies &amp; Legal
            </h1>
            <p className="font-body text-sm sm:text-base text-[#57534E] max-w-2xl leading-relaxed m-0">
              Clear, strict guidelines covering delivery timelines, damaged-item-only returns (with mandatory unboxing photo/video proof), size replacements, client privacy, and purchase terms.
            </p>
          </div>
        </header>

        {/* Key Policy Commitments Bar */}
        <section
          aria-label="Key store policy metrics"
          className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
        >
          {[
            {
              label: 'Damaged Returns',
              value: '48 Hours',
              sub: 'Unboxing photo/video required',
            },
            {
              label: 'Size Issues',
              value: 'Replacement Only',
              sub: 'Within 7 days · No cash refund',
            },
            {
              label: 'Shipping Rates',
              value: 'Calculated at checkout',
              sub: '7–10 business days transit',
            },
            {
              label: 'Order Cancellations',
              value: 'Within 24 Hours',
              sub: 'Before fulfillment begins',
            },
          ].map((metric) => (
            <div
              key={metric.label}
              className="p-4 sm:p-5 bg-white rounded-2xl border border-[#E7E0D6] shadow-xs"
            >
              <span className="font-display text-[10px] font-semibold tracking-[0.16em] uppercase text-[#78716C] block">
                {metric.label}
              </span>
              <strong className="font-serif text-xl sm:text-2xl font-normal text-[#1C1917] block mt-1">
                {metric.value}
              </strong>
              <span className="font-body text-xs text-[#78716C] block mt-0.5">
                {metric.sub}
              </span>
            </div>
          ))}
        </section>

        {/* 2x2 Editorial Policy Cards */}
        <section
          aria-label="Store policy documents"
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          {documents.map((policy, idx) => (
            <Link
              key={policy.slug}
              to={`/policies/${policy.slug}`}
              className="group flex flex-col justify-between p-6 sm:p-8 bg-white rounded-2xl border border-[#E7E0D6] hover:border-[#1C1917] transition-all duration-300 no-underline shadow-xs hover:shadow-md"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-[10px] font-bold tracking-[0.2em] uppercase text-[#78716C]">
                    0{idx + 1} · {policy.badge}
                  </span>
                  <span className="font-display text-[10px] font-semibold tracking-wider uppercase text-[#78716C] bg-[#FAF8F5] px-2.5 py-1 rounded-full border border-[#E7E0D6]">
                    {policy.effectiveDate}
                  </span>
                </div>

                <div>
                  <h2 className="font-serif text-2xl font-normal text-[#1C1917] m-0 group-hover:underline underline-offset-4">
                    {policy.title}
                  </h2>
                  <p className="font-body text-sm text-[#57534E] leading-relaxed m-0 mt-2">
                    {policy.cardSummary}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  {policy.highlights.slice(0, 2).map((h) => (
                    <div
                      key={h.label}
                      className="p-3 rounded-xl bg-[#FAF8F5] border border-[#EFE9DF]"
                    >
                      <span className="font-display text-[9px] font-semibold uppercase tracking-widest text-[#78716C] block">
                        {h.label}
                      </span>
                      <span className="font-body text-xs font-bold text-[#1C1917] block mt-0.5">
                        {h.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-[#EFE9DF] flex items-center justify-between">
                <span className="font-display text-[11px] font-bold tracking-[0.18em] uppercase text-[#1C1917]">
                  Read Full Document
                </span>
                <span className="font-display text-sm text-[#1C1917] group-hover:translate-x-1 transition-transform duration-200">
                  →
                </span>
              </div>
            </Link>
          ))}
        </section>

        {/* Bottom Concierge Callout Banner */}
        <section className="p-6 sm:p-10 rounded-2xl bg-[#141210] text-[#FAF8F5] flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <span className="font-display text-[10px] font-semibold tracking-[0.25em] uppercase text-[#A8A29E] block">
              Direct Atelier Concierge
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-normal text-white m-0">
              Need help with a return, sizing, or delivery?
            </h2>
            <p className="font-body text-sm text-[#D6D3D1] m-0 leading-relaxed">
              Submit returns within 7 days via your order history, or write our client care desk with your order number and photos for damaged or incorrect pieces.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/contact"
              className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-[#FAF8F5] text-[#141210] font-display text-[11px] font-bold tracking-[0.18em] uppercase no-underline hover:bg-[#E7E0D6] transition-colors"
            >
              Contact Us Form →
            </Link>
            <Link
              to="/account/orders"
              className="inline-flex items-center justify-center px-6 py-3 rounded-full border border-[#FAF8F5]/30 text-[#FAF8F5] font-display text-[11px] font-bold tracking-[0.18em] uppercase no-underline hover:border-[#FAF8F5] transition-colors"
            >
              View Orders →
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
