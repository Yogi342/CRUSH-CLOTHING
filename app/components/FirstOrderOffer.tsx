import {useState} from 'react';
import {
  FIRST_ORDER_OFFER_CONFIG,
  type FirstOrderOfferConfig,
} from '~/lib/offers';
import {trackGA4Interaction} from '~/lib/ga4';
import {trackClarityEvent} from '~/lib/clarity';

export function FirstOrderOffer({
  config = FIRST_ORDER_OFFER_CONFIG,
  onApplyCode,
}: {
  config?: FirstOrderOfferConfig;
  onApplyCode?: (code: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [showTerms, setShowTerms] = useState(false);

  if (!config.enabled || !config.discountCode) {
    return null;
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(config.discountCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
    onApplyCode?.(config.discountCode);
    trackGA4Interaction('first_order_offer_interaction', {
      action: 'copy_code',
      discount_percent: config.discountPercent,
    });
    trackClarityEvent('first_order_offer_interaction');
  };

  return (
    <div className="rounded-2xl border border-[#E7E0D6] bg-[#FAF8F5] p-3.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-display text-xs font-bold uppercase tracking-wider text-[#1C1917] m-0">
            {config.headline}
          </p>
          <p className="font-body text-[11px] text-[#57534E] m-0 mt-0.5">
            {config.eligibilityNote}
            {config.minPurchaseUsd > 0 ? ` · Min. $${config.minPurchaseUsd}` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleCopy()}
          className="rounded-full border border-[#1C1917] bg-white px-3.5 py-1.5 font-display text-[10px] font-bold uppercase tracking-wider text-[#1C1917] hover:bg-[#1C1917] hover:text-white transition-colors cursor-pointer"
        >
          {copied ? `Copied ${config.discountCode}` : `Use ${config.discountCode}`}
        </button>
      </div>

      <div>
        <button
          type="button"
          onClick={() => {
            const next = !showTerms;
            setShowTerms(next);
            if (next) {
              trackGA4Interaction('first_order_offer_interaction', {
                action: 'view_terms',
              });
            }
          }}
          aria-expanded={showTerms}
          className="font-display text-[10px] uppercase tracking-wider text-[#78716C] underline underline-offset-4 bg-transparent border-0 p-0 cursor-pointer hover:text-[#1C1917]"
        >
          {showTerms ? 'Hide terms' : 'Offer terms'}
        </button>
        {showTerms && (
          <p className="font-body text-[11px] text-[#57534E] mt-1.5 mb-0 leading-relaxed">
            {config.termsText}
          </p>
        )}
      </div>
    </div>
  );
}
