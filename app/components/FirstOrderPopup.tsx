import {useEffect, useState, type FormEvent} from 'react';
import {useFetcher} from 'react-router';
import {identifyKlaviyoClient} from '~/lib/klaviyo';
import {identifyTikTokUser} from '~/lib/tiktok';

const SUBSCRIBED_KEY = 'crush_newsletter_subscribed';
const DISMISSED_KEY = 'crush_first_order_popup_dismissed';

/**
 * 10% First-Order Email Capture Popup.
 * Appears after 15 seconds or on desktop exit intent, subscribes via Klaviyo,
 * and stays suppressed for returning subscribers or dismissed sessions.
 */
export function FirstOrderPopup() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [localError, setLocalError] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const fetcher = useFetcher<{success?: string; error?: string}>({
    key: 'first-order-popup',
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (
        window.localStorage.getItem(SUBSCRIBED_KEY) === '1' ||
        window.sessionStorage.getItem(DISMISSED_KEY) === '1'
      ) {
        return;
      }
    } catch {
      return;
    }

    let triggered = false;
    const triggerPopup = () => {
      if (triggered) return;
      triggered = true;
      setOpen(true);
    };

    const timer = window.setTimeout(triggerPopup, 15000);

    const handleMouseLeave = (e: MouseEvent) => {
      if (e.clientY <= 0) {
        triggerPopup();
      }
    };

    document.addEventListener('mouseleave', handleMouseLeave);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  useEffect(() => {
    if (fetcher.data?.success) {
      setSubscribed(true);
      try {
        window.localStorage.setItem(SUBSCRIBED_KEY, '1');
      } catch {
        // ignore storage errors
      }
    }
  }, [fetcher.data]);

  const closePopup = () => {
    setOpen(false);
    try {
      window.sessionStorage.setItem(DISMISSED_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePopup();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (honeypot.trim()) return;
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    setLocalError('');
    identifyKlaviyoClient(trimmed);
    void identifyTikTokUser({email: trimmed, externalId: trimmed});
    void fetcher.submit(
      {
        intent: 'newsletter_subscribe',
        email: trimmed,
        _website_hp: honeypot,
      },
      {method: 'POST', action: '/account'},
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="first-order-popup-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-md rounded-3xl bg-white text-[#1C1917] border border-[#E7E0D6] shadow-2xl p-6 sm:p-8 space-y-5">
        <button
          type="button"
          onClick={closePopup}
          aria-label="Close offer popup"
          className="absolute top-4 right-4 w-8 h-8 rounded-full border border-neutral-200 flex items-center justify-center text-sm text-neutral-600 hover:text-black cursor-pointer bg-transparent"
        >
          ✕
        </button>

        <div className="space-y-2 pr-6">
          <span className="inline-block font-display text-[10px] font-bold uppercase tracking-[0.24em] text-amber-800">
            CRUSH Inner Circle
          </span>
          <h2
            id="first-order-popup-title"
            className="font-editorial text-2xl sm:text-3xl font-semibold leading-tight m-0"
          >
            Unlock 10% Off Your First Order
          </h2>
          <p className="font-body text-xs sm:text-sm text-neutral-600 m-0 leading-relaxed">
            Join for early access to new drops, restock alerts, and your 10% welcome code.
          </p>
        </div>

        {subscribed ? (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-2">
            <p className="font-display text-xs font-bold uppercase tracking-wider m-0">
              ✓ You&apos;re In!
            </p>
            <p className="font-body text-xs m-0">
              {fetcher.data?.success || 'Check your inbox for your 10% first-order welcome code.'}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Hidden honeypot for bot protection */}
            <input
              type="text"
              name="_website_hp"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="hidden"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address..."
              aria-label="Email address for 10% off"
              className="w-full px-4 py-3 rounded-full border border-[#E7E0D6] font-body text-sm outline-none focus:border-[#1C1917]"
            />
            {(localError || fetcher.data?.error) && (
              <p role="alert" className="text-xs text-rose-600 m-0">
                {localError || fetcher.data?.error}
              </p>
            )}
            <button
              type="submit"
              disabled={fetcher.state !== 'idle'}
              className="w-full py-3.5 rounded-full bg-[#1C1917] hover:bg-black text-white font-display text-xs font-bold uppercase tracking-[0.18em] cursor-pointer transition-colors disabled:opacity-60"
            >
              {fetcher.state !== 'idle' ? 'Subscribing...' : 'Claim 10% Off →'}
            </button>
          </form>
        )}

        <button
          type="button"
          onClick={closePopup}
          className="w-full text-center font-display text-[10px] uppercase tracking-widest text-neutral-500 hover:text-neutral-900 bg-transparent border-0 cursor-pointer"
        >
          No thanks, I&apos;ll pay full price
        </button>
      </div>
    </div>
  );
}
