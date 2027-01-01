import {useState} from 'react';
import {Link} from 'react-router';
import {RETURN_POLICY_SUMMARY, type ReturnPolicySummaryConfig} from '~/lib/policies';
import {trackGA4Interaction} from '~/lib/ga4';
import {trackClarityEvent} from '~/lib/clarity';

export function ReturnConfidence({
  config = RETURN_POLICY_SUMMARY,
  productHandle,
  customReturnNote,
}: {
  config?: ReturnPolicySummaryConfig;
  productHandle?: string;
  customReturnNote?: string | null;
}) {
  const [expanded, setExpanded] = useState(false);

  const handleToggle = () => {
    const next = !expanded;
    setExpanded(next);
    if (next) {
      trackGA4Interaction('return_policy_viewed', {
        product_handle: productHandle,
        window_days: config.windowDays,
      });
      trackClarityEvent('return_policy_viewed');
    }
  };

  return (
    <div className="rounded-2xl border border-[#E7E0D6] bg-white p-4 space-y-2.5">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-0.5">
          <span className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-[#78716C] block">
            {config.windowDays}-Day Return &amp; Replacement Policy
          </span>
          <p className="font-body text-xs text-[#1C1917] leading-relaxed m-0">
            {config.eligibleRefundReasons} {config.replacementReasons}
          </p>
        </div>
      </div>

      {customReturnNote && (
        <p className="font-body text-xs text-[#57534E] bg-[#FAF8F5] rounded-xl px-3 py-2 m-0 border border-[#E7E0D6]">
          {customReturnNote}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleToggle}
          aria-expanded={expanded}
          className="font-display text-[10px] font-semibold uppercase tracking-[0.14em] text-[#1C1917] underline underline-offset-4 bg-transparent border-0 p-0 cursor-pointer hover:opacity-75"
        >
          {expanded ? 'Hide return details' : 'View eligibility & refund timeline'}
        </button>

        <Link
          to={config.policyPath}
          className="font-display text-[10px] font-semibold uppercase tracking-[0.14em] text-[#78716C] hover:text-[#1C1917] no-underline"
        >
          Full Return Policy →
        </Link>
      </div>

      {expanded && (
        <ul className="list-none p-0 m-0 pt-2 border-t border-[#E7E0D6] space-y-1.5 font-body text-[11px] text-[#57534E] leading-relaxed">
          <li>
            <strong className="text-[#1C1917]">Window:</strong> {config.windowNote}.
          </li>
          <li>
            <strong className="text-[#1C1917]">Refund Timing:</strong> {config.refundTimeline}
          </li>
          <li>
            <strong className="text-[#1C1917]">Condition:</strong> {config.conditionSummary}
          </li>
          <li>
            <strong className="text-[#1C1917]">Return Shipping:</strong> {config.returnShippingNote}
          </li>
          <li>
            <strong className="text-[#1C1917]">Final Sale:</strong> {config.finalSaleNote}
          </li>
        </ul>
      )}
    </div>
  );
}
