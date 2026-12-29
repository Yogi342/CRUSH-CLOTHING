import {useEffect, useMemo, useState} from 'react';
import {
  BESTIE_MIN_ORDER_LABEL,
  BESTIE_OFFER_LABEL,
  BESTIE_REWARD_LABEL,
  BESTIE_TTL_HOURS,
  BESTIE_TTL_MS,
  buildBestiePassUrl,
  buildBestieShareMessage,
} from '~/lib/bestie';

interface BestiePassButtonProps {
  redirectPath?: string;
  productTitle?: string | null;
  defaultEmail?: string | null;
  variant?: 'pdp' | 'cart';
}

export function BestiePassButton({
  redirectPath,
  productTitle,
  defaultEmail,
  variant = 'pdp',
}: BestiePassButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          variant === 'cart'
            ? 'w-full rounded-full border border-[#E7E0D6] bg-white px-4 py-2.5 text-[10px] font-display font-bold uppercase tracking-[0.16em] text-[#1C1917] hover:border-[#1C1917] transition-colors cursor-pointer flex items-center justify-center gap-2'
            : 'w-full rounded-full border border-[#E7E0D6] bg-[#FAF8F5] px-4 py-3 text-[11px] font-display font-bold uppercase tracking-[0.16em] text-[#1C1917] hover:border-[#1C1917] transition-colors cursor-pointer flex items-center justify-center gap-2'
        }
      >
        <span aria-hidden="true">✦</span>
        <span>
          Bestie {BESTIE_TTL_HOURS}h Pass · Give {BESTIE_OFFER_LABEL}, Get{' '}
          {BESTIE_REWARD_LABEL}
        </span>
      </button>

      {open && (
        <BestiePassModal
          onClose={() => setOpen(false)}
          redirectPath={redirectPath}
          productTitle={productTitle}
          defaultEmail={defaultEmail}
        />
      )}
    </>
  );
}

function BestiePassModal({
  onClose,
  redirectPath,
  productTitle,
  defaultEmail,
}: {
  onClose: () => void;
  redirectPath?: string;
  productTitle?: string | null;
  defaultEmail?: string | null;
}) {
  const [email, setEmail] = useState(defaultEmail || '');
  const [copiedState, setCopiedState] = useState<'none' | 'link' | 'ig'>('none');
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [expiresAt] = useState(() => Date.now() + BESTIE_TTL_MS);

  useEffect(() => {
    setCanNativeShare(
      typeof navigator !== 'undefined' && typeof navigator.share === 'function',
    );

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const origin =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://www.crushclothing.co';

  const shareUrl = useMemo(
    () =>
      buildBestiePassUrl({
        origin,
        redirectPath,
        referrer: email.trim() || null,
        expiresAt,
      }),
    [origin, redirectPath, email, expiresAt],
  );

  const shareMessage = useMemo(
    () => buildBestieShareMessage(shareUrl, productTitle),
    [shareUrl, productTitle],
  );

  const encodedMessage = encodeURIComponent(shareMessage);
  const whatsappHref = `https://wa.me/?text=${encodedMessage}`;
  const smsHref = `sms:?&body=${encodedMessage}`;

  const copyText = async (text: string, state: 'link' | 'ig') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedState(state);
      setTimeout(() => setCopiedState('none'), 2600);
    } catch {
      setCopiedState('none');
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) {
      await copyText(shareMessage, 'link');
      return;
    }
    try {
      await navigator.share({
        title: `CRUSH CLOTHING — ${BESTIE_OFFER_LABEL} Bestie Pass`,
        text: shareMessage,
        url: shareUrl,
      });
    } catch {
      // User dismissed native share sheet
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Share 48-hour Bestie Pass"
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <button
        type="button"
        aria-label="Close Bestie Pass modal backdrop"
        onClick={onClose}
        className="absolute inset-0 h-full w-full border-0 bg-transparent cursor-default"
      />
      <div className="relative z-10 w-full max-w-md space-y-5 rounded-3xl border border-[#E7E0D6] bg-white p-6 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <span className="block font-display text-[10px] font-bold uppercase tracking-[0.24em] text-[#78716C]">
              {BESTIE_TTL_HOURS}-Hour Private Drop
            </span>
            <h3 className="m-0 font-editorial text-2xl font-bold tracking-tight text-[#1C1917]">
              Give {BESTIE_OFFER_LABEL}, Get {BESTIE_REWARD_LABEL}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Bestie Pass modal"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E7E0D6] bg-transparent text-xs text-[#1C1917] cursor-pointer"
          >
            ✕
          </button>
        </div>

        <p className="m-0 font-body text-xs leading-relaxed text-[#57534E]">
          Your bestie gets <strong>{BESTIE_OFFER_LABEL}</strong> on orders of <strong>{BESTIE_MIN_ORDER_LABEL}</strong> automatically applied for the next <strong>{BESTIE_TTL_HOURS} hours</strong>. Once she orders, you earn <strong>{BESTIE_REWARD_LABEL}</strong> toward your next drop.
        </p>

        <div className="space-y-1.5">
          <label
            htmlFor="bestie-referrer-email"
            className="block font-display text-[10px] font-bold uppercase tracking-[0.18em] text-[#78716C]"
          >
            Your Email (for your {BESTIE_REWARD_LABEL})
          </label>
          <input
            id="bestie-referrer-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF8F5] px-3.5 py-2.5 font-body text-xs text-[#1C1917] outline-none"
          />
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => {
              void handleNativeShare();
            }}
            className="crush-btn crush-btn-primary w-full py-3.5 text-[11px]"
          >
            {canNativeShare
              ? 'Share via iMessage / WhatsApp / IG →'
              : 'Copy Bestie Pass Message →'}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="crush-btn crush-btn-secondary px-3 py-2.5 text-[10px] no-underline"
            >
              WhatsApp
            </a>
            <a
              href={smsHref}
              className="crush-btn crush-btn-secondary px-3 py-2.5 text-[10px] no-underline"
            >
              iMessage / SMS
            </a>
          </div>

          <button
            type="button"
            onClick={() => {
              void copyText(shareMessage, 'ig');
            }}
            className="w-full rounded-full border border-[#E7E0D6] bg-[#FAF8F5] px-4 py-2.5 font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[#1C1917] cursor-pointer"
          >
            {copiedState === 'ig'
              ? '✓ Copied! Open Instagram DM & Paste'
              : copiedState === 'link'
                ? '✓ Pass Copied!'
                : 'Copy for Instagram DM'}
          </button>
        </div>

        <p className="m-0 text-center font-body text-[10px] text-[#78716C]">
          Valid for {BESTIE_TTL_HOURS} hours on {BESTIE_MIN_ORDER_LABEL} orders · Auto-applied via code BESTIE15
        </p>
      </div>
    </div>
  );
}
