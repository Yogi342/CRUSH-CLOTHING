interface FreeShippingMeterProps {
  subtotalAmount?: string;
  threshold?: number;
}

export function FreeShippingMeter({
  subtotalAmount: _subtotalAmount,
  threshold: _threshold = 5.0,
}: FreeShippingMeterProps) {
  return (
    <div className="crush-shipping-meter py-3 px-3.5 bg-[var(--color-stone-light)]/70 border border-[var(--color-stone)] mb-4">
      <div className="flex items-center justify-between gap-2 mb-2 font-display text-[10px] sm:text-[11px] tracking-wider uppercase text-[var(--color-ink)]">
        <span className="font-semibold flex items-center gap-1.5">
          <span className="text-xs text-emerald-700">✦</span>
          <span className="text-[var(--color-ink)] font-bold">
            $5.00 Flat-Rate Shipping On All Orders
          </span>
        </span>
        <span className="text-[10px] text-emerald-800 shrink-0 font-display font-bold tracking-widest uppercase">
          Active
        </span>
      </div>

      {/* Full Flat-Rate Progress Bar */}
      <div className="h-1.5 w-full bg-[var(--color-stone)] rounded-none overflow-hidden relative">
        <div
          className="h-full bg-emerald-700 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{width: '100%'}}
        />
      </div>
    </div>
  );
}

