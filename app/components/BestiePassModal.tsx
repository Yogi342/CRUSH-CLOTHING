import {
  BESTIE_MIN_ORDER_LABEL,
  BESTIE_OFFER_LABEL,
  BESTIE_REWARD_LABEL,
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
            ✦ Bestie {BESTIE_TTL_HOURS}h Pass:
          </span>{' '}
          Order to receive your private link &amp; code by email — give{' '}
          <strong>{BESTIE_OFFER_LABEL}</strong> ({BESTIE_MIN_ORDER_LABEL}), get{' '}
          <strong>{BESTIE_REWARD_LABEL}</strong>.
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
          Bestie {BESTIE_TTL_HOURS}h Pass · Included With Your Order
        </span>
      </div>
      <p className="m-0 mt-1 font-body text-[11px] leading-relaxed text-[#57534E]">
        After you place an order, we&apos;ll email your private {BESTIE_TTL_HOURS}h
        share link &amp; code — your bestie gets{' '}
        <strong>{BESTIE_OFFER_LABEL}</strong> on {BESTIE_MIN_ORDER_LABEL} orders
        and you earn <strong>{BESTIE_REWARD_LABEL}</strong>.
      </p>
    </div>
  );
}
