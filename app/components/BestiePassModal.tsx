import {
  BESTIE_MIN_ORDER_LABEL,
  BESTIE_OFFER_LABEL,
  BESTIE_TTL_HOURS,
} from '~/lib/bestie';

interface BestiePassNoticeProps {
  variant?: 'pdp' | 'cart';
}

export function BestiePassNotice({variant = 'pdp'}: BestiePassNoticeProps) {
  if (variant === 'cart') {
    return (
      <div className="rounded-xl border border-[#E7E0D6] bg-[#FAF8F5] px-3 py-2 text-center">
        <p className="m-0 font-body text-[10px] leading-snug text-[#57534E]">
          <span className="font-display font-bold uppercase tracking-[0.12em] text-[#1C1917]">
            ✦ Bestie Checkout Offer:
          </span>{' '}
          After your order, refer the link from your email within {BESTIE_TTL_HOURS}h — she gets{' '}
          <strong>{BESTIE_OFFER_LABEL}</strong> ({BESTIE_MIN_ORDER_LABEL}) &amp; you get{' '}
          <strong>$10 Store Credit</strong> on your next order.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#E7E0D6] bg-[#FAF8F5] px-4 py-3 text-left">
      <div className="flex items-center gap-1.5">
        <span aria-hidden="true" className="text-[11px] text-[#1C1917]">
          ✦
        </span>
        <span className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-[#1C1917]">
          Bestie Checkout Offer · Valid Sitewide
        </span>
      </div>
      <p className="m-0 mt-1 font-body text-[11px] leading-relaxed text-[#57534E]">
        Order any style and we&apos;ll email your private link. Refer it to your bestie within{' '}
        <strong>{BESTIE_TTL_HOURS} hours</strong> — she gets{' '}
        <strong>{BESTIE_OFFER_LABEL}</strong> ({BESTIE_MIN_ORDER_LABEL} orders, all products) and you earn{' '}
        <strong>$10 Store Credit</strong> applied to your next order.
      </p>
    </div>
  );
}
