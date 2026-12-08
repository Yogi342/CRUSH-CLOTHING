import {useEffect, useRef, useState, type FormEvent} from 'react';
import {Link, useFetcher} from 'react-router';
import {identifyTikTokUser, trackTikTokEvent} from '~/lib/tiktok';

export interface ContactActionResult {
  ok?: boolean;
  error?: string;
  ticketId?: string;
  submitted?: {
    name: string;
    email: string;
    topic: string;
    orderNumber: string;
    message: string;
  };
}

const INQUIRY_TOPICS = [
  'Order Status & Tracking',
  '7-Day Return / Damaged Item',
  'Sizing & Fit Advice',
  '24h Order Cancellation',
  'Privacy & Account Help',
] as const;

const CONCIERGE_FAQS = [
  {
    q: 'How do I initiate a return or report a damaged piece?',
    a: 'Return requests must be opened within 7 calendar days of delivery (from your final parcel delivery date for split shipments). For damaged, defective, or incorrect items, include clear photos of the piece, hangtags, and original barcode garment sleeve so we can cover return shipping.',
  },
  {
    q: 'Can I modify or cancel an order after checkout?',
    a: 'Orders enter rapid fulfillment right after payment. Cancellations may be possible within 24 hours only while the "Cancel Order" option remains visible under Account → Orders. Once warehouse processing begins, please wait for delivery and request a standard 7-day return.',
  },
  {
    q: 'Do you offer direct size or color exchanges?',
    a: 'Direct exchanges are not offered so popular sizes never sell out during return transit. Simply request a 7-day return for a refund to your original payment method (processed in 5–7 business days after inspection) and place a new order for the size or colorway you prefer.',
  },
  {
    q: 'What is the shipping charge and delivery timeframe?',
    a: 'We charge a simple $5.00 USD flat shipping rate across all orders—no minimum order required. Delivery typically arrives within 4 to 14 business days, and multi-hub orders may arrive in split packages at no extra fee.',
  },
  {
    q: 'Which items are considered Final Sale?',
    a: 'Bodysuits, swimwear, intimates & lingerie, jewelry, beauty products, face masks, and clearance/final-sale pieces are final sale and cannot be returned unless damaged or incorrect upon arrival.',
  },
];

export function ContactAtelierView() {
  const fetcher = useFetcher<ContactActionResult>();
  const [topic, setTopic] = useState<string>(INQUIRY_TOPICS[0]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [message, setMessage] = useState('');
  const [clientError, setClientError] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const isSubmitting = fetcher.state !== 'idle';
  const result = fetcher.data;
  const lastTrackedTicketRef = useRef<string | null>(null);

  useEffect(() => {
    if (
      result?.ok &&
      result.ticketId &&
      lastTrackedTicketRef.current !== result.ticketId
    ) {
      lastTrackedTicketRef.current = result.ticketId;
      void identifyTikTokUser({
        email: result.submitted?.email,
        externalId: result.submitted?.email || result.ticketId,
      }).then(() => {
        trackTikTokEvent('Contact', {
          description: result.submitted?.topic || 'Concierge Inquiry',
        });
      });
    }
  }, [result]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText('hello@crushclothing.co');
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      setCopiedEmail(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setClientError('');

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      setClientError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setClientError('Please enter a valid email address so we can reply.');
      return;
    }
    if (trimmedMessage.length < 10) {
      setClientError('Please share a brief description of how we can help.');
      return;
    }

    const fd = new FormData();
    fd.set('name', trimmedName);
    fd.set('email', trimmedEmail);
    fd.set('topic', topic);
    fd.set('orderNumber', orderNumber.trim());
    fd.set('message', trimmedMessage);

    void fetcher.submit(fd, {method: 'POST', action: '/contact'});
  };

  const mailtoFallbackHref = (() => {
    const sub = result?.submitted;
    const subj = `[CRUSH Concierge${result?.ticketId ? ` · ${result.ticketId}` : ''}] ${sub?.topic || topic}`;
    const bodyLines = [
      `Name: ${sub?.name || name}`,
      `Email: ${sub?.email || email}`,
      sub?.orderNumber || orderNumber
        ? `Order Number: ${sub?.orderNumber || orderNumber}`
        : null,
      '',
      sub?.message || message,
    ]
      .filter((line) => line !== null)
      .join('\n');
    return `mailto:hello@crushclothing.co?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(bodyLines)}`;
  })();

  return (
    <div className="crush-contact-page bg-[#FAF8F5] text-[#1C1917] min-h-[80vh] py-10 sm:py-16 border-b border-[#E7E0D6]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 sm:space-y-12">
        {/* Top Breadcrumb & Status */}
        <nav
          aria-label="Contact breadcrumb"
          className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-[#E7E0D6]"
        >
          <div className="flex items-center gap-2 font-display text-[10px] sm:text-[11px] font-semibold tracking-[0.18em] uppercase text-[#78716C]">
            <Link to="/" className="hover:text-[#1C1917] no-underline text-[#78716C]">
              Atelier Home
            </Link>
            <span>/</span>
            <span className="text-[#1C1917]">Contact Us</span>
          </div>

          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#E7E0D6] font-display text-[10px] font-semibold tracking-[0.16em] uppercase text-[#57534E]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
            Concierge Online · Mon–Fri EST
          </span>
        </nav>

        {/* Hero Heading */}
        <header className="space-y-3 max-w-3xl">
          <span className="font-display text-[10px] font-bold tracking-[0.28em] uppercase text-[#78716C] block">
            CRUSH CLOTHING · Client Care &amp; Styling Desk
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl font-normal tracking-tight text-[#1C1917] m-0">
            Contact the Atelier
          </h1>
          <p className="font-body text-sm sm:text-base text-[#57534E] leading-relaxed m-0">
            Questions on garment sizing, an active order, our 7-day return window, or reporting a damaged item? Our client care specialists respond Monday through Friday within one business day.
          </p>
        </header>

        {/* Fast Self-Service Triage Strip */}
        <section
          aria-label="Quick help shortcuts"
          className="grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          <Link
            to="/account/orders"
            className="group p-5 bg-white rounded-2xl border border-[#E7E0D6] hover:border-[#1C1917] transition-all no-underline shadow-xs flex flex-col justify-between gap-3"
          >
            <div className="space-y-1.5">
              <span className="font-display text-[10px] font-bold tracking-[0.2em] uppercase text-[#78716C] block">
                01 · Self-Service
              </span>
              <h2 className="font-serif text-lg font-normal text-[#1C1917] m-0 group-hover:underline">
                Track Orders &amp; Cancellations
              </h2>
              <p className="font-body text-xs text-[#57534E] leading-relaxed m-0">
                View live tracking milestones or cancel eligible pre-fulfillment orders within 24 hours.
              </p>
            </div>
            <span className="font-display text-[10px] font-bold tracking-[0.18em] uppercase text-[#1C1917]">
              Open Account Orders →
            </span>
          </Link>

          <Link
            to="/policies/refund-policy"
            className="group p-5 bg-white rounded-2xl border border-[#E7E0D6] hover:border-[#1C1917] transition-all no-underline shadow-xs flex flex-col justify-between gap-3"
          >
            <div className="space-y-1.5">
              <span className="font-display text-[10px] font-bold tracking-[0.2em] uppercase text-[#78716C] block">
                02 · 7-Day Window
              </span>
              <h2 className="font-serif text-lg font-normal text-[#1C1917] m-0 group-hover:underline">
                Returns &amp; Damaged Claims
              </h2>
              <p className="font-body text-xs text-[#57534E] leading-relaxed m-0">
                5–7 business day refund processing to original payment. Include photos for defective pieces.
              </p>
            </div>
            <span className="font-display text-[10px] font-bold tracking-[0.18em] uppercase text-[#1C1917]">
              Read Refund Policy →
            </span>
          </Link>

          <Link
            to="/policies/shipping-policy"
            className="group p-5 bg-white rounded-2xl border border-[#E7E0D6] hover:border-[#1C1917] transition-all no-underline shadow-xs flex flex-col justify-between gap-3"
          >
            <div className="space-y-1.5">
              <span className="font-display text-[10px] font-bold tracking-[0.2em] uppercase text-[#78716C] block">
                03 · $5.00 Flat Rate
              </span>
              <h2 className="font-serif text-lg font-normal text-[#1C1917] m-0 group-hover:underline">
                Shipping &amp; Delivery Windows
              </h2>
              <p className="font-body text-xs text-[#57534E] leading-relaxed m-0">
                Flat $5.00 shipping on all orders, 4–14 business day transit, and split-package details.
              </p>
            </div>
            <span className="font-display text-[10px] font-bold tracking-[0.18em] uppercase text-[#1C1917]">
              Read Shipping Policy →
            </span>
          </Link>
        </section>

        {/* Main 2-Column Interactive Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* LEFT COLUMN: Direct Contact Details + FAQ */}
          <div className="lg:col-span-5 space-y-6">
            {/* Dark Editorial Concierge Info Card */}
            <div className="p-6 sm:p-8 rounded-2xl bg-[#141210] text-[#FAF8F5] space-y-6 shadow-sm">
              <div className="space-y-2 border-b border-white/10 pb-5">
                <span className="font-display text-[10px] font-bold tracking-[0.24em] uppercase text-[#A8A29E] block">
                  Direct Concierge Channels
                </span>
                <h2 className="font-serif text-2xl font-normal text-white m-0">
                  Reach Us Directly
                </h2>
                <p className="font-body text-xs text-[#D6D3D1] leading-relaxed m-0">
                  For expedited assistance on returns, damaged items, or privacy requests, include your order number and photos when emailing.
                </p>
              </div>

              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
                  <span className="font-display text-[10px] font-semibold tracking-[0.18em] uppercase text-[#A8A29E] block">
                    Client Care Email
                  </span>
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <a
                      href="mailto:hello@crushclothing.co"
                      className="font-body text-sm font-semibold text-white no-underline hover:underline"
                    >
                      hello@crushclothing.co
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        void handleCopyEmail();
                      }}
                      className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/15 font-display text-[10px] font-semibold tracking-wider uppercase cursor-pointer transition-colors"
                    >
                      {copiedEmail ? '✓ Copied' : 'Copy Email'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                    <span className="font-display text-[9px] font-semibold tracking-[0.16em] uppercase text-[#A8A29E] block">
                      Atelier Hours
                    </span>
                    <span className="font-body text-xs font-semibold text-white block mt-1">
                      Mon – Fri
                    </span>
                    <span className="font-body text-[11px] text-[#D6D3D1] block">
                      9 AM – 6 PM EST
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                    <span className="font-display text-[9px] font-semibold tracking-[0.16em] uppercase text-[#A8A29E] block">
                      Response Time
                    </span>
                    <span className="font-body text-xs font-semibold text-white block mt-1">
                      Within 24 Hours
                    </span>
                    <span className="font-body text-[11px] text-[#D6D3D1] block">
                      Business days
                    </span>
                  </div>
                </div>

                <div className="pt-1 flex flex-wrap gap-3 text-[11px] font-display uppercase tracking-wider">
                  <Link
                    to="/policies"
                    className="text-[#FAF8F5] hover:text-white underline underline-offset-4"
                  >
                    All Policies
                  </Link>
                  <span className="text-white/30">·</span>
                  <Link
                    to="/policies/terms-of-service"
                    className="text-[#FAF8F5] hover:text-white underline underline-offset-4"
                  >
                    Terms
                  </Link>
                  <span className="text-white/30">·</span>
                  <Link
                    to="/policies/privacy-policy"
                    className="text-[#FAF8F5] hover:text-white underline underline-offset-4"
                  >
                    Privacy
                  </Link>
                </div>
              </div>
            </div>

            {/* Interactive FAQ Accordion */}
            <div className="p-6 bg-white rounded-2xl border border-[#E7E0D6] shadow-xs space-y-4">
              <div className="space-y-1">
                <span className="font-display text-[10px] font-bold tracking-[0.22em] uppercase text-[#78716C] block">
                  Common Questions
                </span>
                <h2 className="font-serif text-xl font-normal text-[#1C1917] m-0">
                  Quick Answers Before Writing
                </h2>
              </div>

              <div className="divide-y divide-[#EFE9DF]">
                {CONCIERGE_FAQS.map((faq, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div key={faq.q} className="py-3 first:pt-1 last:pb-1">
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                        className="w-full flex items-start justify-between gap-3 text-left bg-transparent border-0 p-0 cursor-pointer"
                      >
                        <span className="font-body text-xs sm:text-sm font-semibold text-[#1C1917] leading-snug">
                          {faq.q}
                        </span>
                        <span className="font-display text-sm text-[#78716C] shrink-0">
                          {isOpen ? '−' : '+'}
                        </span>
                      </button>
                      {isOpen && (
                        <p className="font-body text-xs text-[#57534E] leading-relaxed m-0 mt-2 pr-4">
                          {faq.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Client Care Inquiry Form */}
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 bg-white rounded-2xl border border-[#E7E0D6] shadow-xs space-y-6">
            <div className="space-y-1.5 border-b border-[#EFE9DF] pb-5">
              <span className="font-display text-[10px] font-bold tracking-[0.22em] uppercase text-[#78716C] block">
                Send A Concierge Request
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-normal text-[#1C1917] m-0">
                Message Client Care
              </h2>
              <p className="font-body text-xs sm:text-sm text-[#57534E] m-0">
                Select your topic below and share your order number if applicable. We respond to every message personally.
              </p>
            </div>

            {result?.ok ? (
              <div
                role="status"
                className="p-6 sm:p-8 rounded-2xl bg-[#FAF8F5] border border-[#E7E0D6] space-y-5"
              >
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-emerald-700 text-white text-sm font-bold shrink-0">
                    ✓
                  </span>
                  <div>
                    <span className="font-display text-[10px] font-bold tracking-[0.2em] uppercase text-emerald-800 block">
                      Inquiry Logged · {result.ticketId}
                    </span>
                    <h3 className="font-serif text-xl sm:text-2xl font-normal text-[#1C1917] m-0">
                      Thank you, {result.submitted?.name}
                    </h3>
                  </div>
                </div>

                <p className="font-body text-sm text-[#44403C] leading-relaxed m-0">
                  Your message regarding <strong>{result.submitted?.topic}</strong> is prepared for our Client Care team. Expect a reply at <strong>{result.submitted?.email}</strong> within one business day (Mon–Fri, EST).
                </p>

                <div className="p-4 rounded-xl bg-white border border-[#E7E0D6] space-y-1.5 font-body text-xs text-[#57534E]">
                  <div>
                    <strong className="text-[#1C1917]">Reference:</strong> {result.ticketId}
                  </div>
                  {result.submitted?.orderNumber && (
                    <div>
                      <strong className="text-[#1C1917]">Order Number:</strong>{' '}
                      {result.submitted.orderNumber}
                    </div>
                  )}
                  <div>
                    <strong className="text-[#1C1917]">Need to attach damaged-item photos?</strong>{' '}
                    Click below to send them straight from your email app with your reference pre-filled.
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href={mailtoFallbackHref}
                    className="crush-btn crush-btn-primary inline-flex items-center gap-2 no-underline"
                  >
                    <span>Send Copy / Attach Photos via Email</span>
                    <span>→</span>
                  </a>
                  <Link
                    to="/collections/all"
                    className="crush-btn crush-btn-secondary inline-flex items-center no-underline"
                  >
                    Continue Shopping
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                {/* Topic Selector Pills */}
                <div className="space-y-2.5">
                  <span className="font-display text-[10px] font-bold tracking-[0.18em] uppercase text-[#57534E] block">
                    1 · Select Inquiry Topic
                  </span>
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Inquiry topic">
                    {INQUIRY_TOPICS.map((item) => {
                      const active = topic === item;
                      return (
                        <button
                          key={item}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setTopic(item)}
                          className={`px-3.5 py-2 rounded-full font-display text-[10px] font-bold tracking-[0.12em] uppercase border cursor-pointer transition-all ${
                            active
                              ? 'bg-[#141210] text-white border-[#141210]'
                              : 'bg-[#FAF8F5] text-[#44403C] border-[#E7E0D6] hover:border-[#1C1917]'
                          }`}
                        >
                          {item}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Contact Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-name"
                      className="font-display text-[10px] font-bold tracking-[0.16em] uppercase text-[#57534E] block"
                    >
                      Full Name *
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ava Montgomery"
                      className="w-full px-4 py-3 rounded-xl bg-[#FAF8F5] border border-[#E7E0D6] focus:border-[#1C1917] font-body text-sm text-[#1C1917] placeholder:text-[#A8A29E] outline-none transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-email"
                      className="font-display text-[10px] font-bold tracking-[0.16em] uppercase text-[#57534E] block"
                    >
                      Email Address *
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-4 py-3 rounded-xl bg-[#FAF8F5] border border-[#E7E0D6] focus:border-[#1C1917] font-body text-sm text-[#1C1917] placeholder:text-[#A8A29E] outline-none transition-colors"
                    />
                  </div>
                </div>

                {/* Order Number */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-order"
                    className="font-display text-[10px] font-bold tracking-[0.16em] uppercase text-[#57534E] block"
                  >
                    Order Number (Optional — Helpful for Orders &amp; 7-Day Returns)
                  </label>
                  <input
                    id="contact-order"
                    name="orderNumber"
                    type="text"
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value)}
                    placeholder="#CR1042"
                    className="w-full px-4 py-3 rounded-xl bg-[#FAF8F5] border border-[#E7E0D6] focus:border-[#1C1917] font-body text-sm text-[#1C1917] placeholder:text-[#A8A29E] outline-none transition-colors"
                  />
                </div>

                {/* Message Body */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-message"
                    className="font-display text-[10px] font-bold tracking-[0.16em] uppercase text-[#57534E] block"
                  >
                    How Can We Assist You? *
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    required
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your sizing question, order details, or return reason..."
                    className="w-full px-4 py-3 rounded-xl bg-[#FAF8F5] border border-[#E7E0D6] focus:border-[#1C1917] font-body text-sm text-[#1C1917] placeholder:text-[#A8A29E] outline-none transition-colors resize-y"
                  />
                </div>

                {(clientError || result?.error) && (
                  <p
                    role="alert"
                    className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-body text-rose-800 m-0"
                  >
                    {clientError || result?.error}
                  </p>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-[#EFE9DF]">
                  <p className="font-body text-[11px] text-[#78716C] m-0">
                    Protected under our{' '}
                    <Link
                      to="/policies/privacy-policy"
                      className="text-[#1C1917] underline underline-offset-2"
                    >
                      Privacy Policy
                    </Link>
                    . We never share your contact details.
                  </p>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="crush-btn crush-btn-primary shrink-0 disabled:opacity-60"
                  >
                    {isSubmitting ? 'Submitting Request...' : 'Send To Client Care →'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
