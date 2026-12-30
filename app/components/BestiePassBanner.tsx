import {useEffect, useState} from 'react';
import {Link, useLocation} from 'react-router';
import {
  BESTIE_DISCOUNT_CODE,
  BESTIE_MIN_ORDER_LABEL,
  BESTIE_OFFER_LABEL,
  formatBestieCountdown,
  type BestiePassSession,
} from '~/lib/bestie';

export function BestiePassBanner({
  bestiePass,
}: {
  bestiePass?: BestiePassSession | null;
}) {
  const location = useLocation();
  const [dismissed, setDismissed] = useState(false);
  const [remainingMs, setRemainingMs] = useState<number | null>(null);

  const searchParams = new URLSearchParams(location.search);
  const urlStatus = searchParams.get('bestie_status');
  const isExpiredFromUrl = urlStatus === 'expired';

  useEffect(() => {
    if (!bestiePass?.expiresAt) {
      setRemainingMs(null);
      return;
    }

    const sync = () => {
      setRemainingMs(Math.max(0, bestiePass.expiresAt - Date.now()));
    };
    sync();
    const interval = setInterval(sync, 1000);
    return () => clearInterval(interval);
  }, [bestiePass?.expiresAt]);

  if (dismissed) return null;

  const isExpired =
    isExpiredFromUrl || (remainingMs !== null && remainingMs <= 0);
  const isActive = Boolean(bestiePass?.code && !isExpired);

  return (
    <div
      role="status"
      aria-live="polite"
      className="relative z-40 w-full border-b border-[#D4AF37]/40 bg-[#0B0B0B] px-3 py-2 text-center text-[#F5EFE5]"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-2.5 gap-y-1 pr-7 font-display text-[9.5px] tracking-[0.14em] uppercase sm:text-[10.5px]">
        {isExpired ? (
          <span>
            This 48h Bestie Pass has expired — browse our latest drops anytime.
          </span>
        ) : isActive ? (
          <>
            <span className="font-bold text-[#F7DF9E]">
              ✦ Bestie Pass Unlocked
            </span>
            <span>
              {BESTIE_OFFER_LABEL} on {BESTIE_MIN_ORDER_LABEL} orders ({bestiePass?.code || BESTIE_DISCOUNT_CODE}) applied to your bag
            </span>
            <span className="rounded-full border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#F7DF9E]">
              {remainingMs !== null ? formatBestieCountdown(remainingMs) : '--:--:--'}
            </span>
          </>
        ) : (
          <>
            <span className="font-bold text-[#F7DF9E]">
              ✦ Bestie Checkout Offer
            </span>
            <span className="text-[#E8E1D6]">
              Order today &amp; share your 48h email link: Give{' '}
              <strong className="text-[#F5EFE5]">{BESTIE_OFFER_LABEL}</strong> ({BESTIE_MIN_ORDER_LABEL}), Earn{' '}
              <strong className="text-[#F7DF9E]">$10 Store Credit</strong>
            </span>
            <Link
              to="/daily-wear"
              className="rounded-full border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-2.5 py-0.5 font-display text-[9px] font-bold tracking-[0.16em] text-[#F7DF9E] no-underline transition-colors hover:bg-[#D4AF37]/25"
            >
              Limited Stock →
            </Link>
          </>
        )}
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss Bestie Pass banner"
        className="absolute right-2.5 top-1/2 -translate-y-1/2 border-0 bg-transparent p-1 text-xs text-[#F5EFE5]/70 hover:text-white cursor-pointer"
      >
        ✕
      </button>
    </div>
  );
}
