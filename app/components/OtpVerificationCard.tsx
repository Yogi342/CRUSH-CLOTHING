import {useState, useEffect, useRef, type ClipboardEvent, type KeyboardEvent, type ChangeEvent} from 'react';
import {Form} from 'react-router';

const OTP_SLOTS = ['slot-0', 'slot-1', 'slot-2', 'slot-3', 'slot-4', 'slot-5'] as const;

interface OtpVerificationCardProps {
  email: string;
  purpose: 'signup' | 'login' | 'reset';
  firstName?: string;
  isSubmitting: boolean;
  errorMessage?: string | null;
  successMessage?: string | null;
  deliveryNotice?: string | null;
  devPasscode?: string | null;
  onCancel?: () => void;
}

export function OtpVerificationCard({
  email,
  purpose,
  firstName,
  isSubmitting,
  errorMessage,
  successMessage,
  deliveryNotice,
  devPasscode,
  onCancel,
}: OtpVerificationCardProps) {
  // 6 digit states
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState<number>(60);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const formRef = useRef<HTMLFormElement>(null);

  // Auto-focus first input on mount
  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  // 60-second countdown timer for resending
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  // Handle single digit input and auto-advance
  const handleChange = (index: number, e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, ''); // digits only

    if (!val) {
      const nextDigits = [...digits];
      nextDigits[index] = '';
      setDigits(nextDigits);
      return;
    }

    const lastChar = val.slice(-1);
    const nextDigits = [...digits];
    nextDigits[index] = lastChar;
    setDigits(nextDigits);

    // Auto-advance to next input
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    } else {
      // If 6th digit entered and all slots filled, auto-submit
      if (nextDigits.every((d) => d !== '')) {
        setTimeout(() => {
          formRef.current?.requestSubmit();
        }, 80);
      }
    }
  };

  // Handle Backspace navigation and Arrow keys
  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (digits[index] === '' && index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  // Handle clipboard paste (e.g. copying "849201" from real email)
  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '');
    if (!pasted) return;

    const sixChars = pasted.slice(0, 6).split('');
    const nextDigits = [...digits];
    for (let i = 0; i < 6; i++) {
      nextDigits[i] = sixChars[i] || '';
    }
    setDigits(nextDigits);

    // Focus last filled box
    const focusIndex = Math.min(sixChars.length, 5);
    inputRefs.current[focusIndex]?.focus();

    // Auto submit if all 6 digits pasted
    if (sixChars.length === 6) {
      setTimeout(() => {
        formRef.current?.requestSubmit();
      }, 100);
    }
  };

  const fullCode = digits.join('');
  const isComplete = fullCode.length === 6;

  // Masked email for security aesthetics: j***e@domain.com
  const maskedEmail = (() => {
    try {
      const [local, domain] = email.split('@');
      if (!domain) return email;
      const maskedLocal =
        local.length <= 2
          ? local.charAt(0) + '***'
          : local.charAt(0) + '***' + local.charAt(local.length - 1);
      return `${maskedLocal}@${domain}`;
    } catch {
      return email;
    }
  })();

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Top Lock Icon & Atelier Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-neutral-900 text-white mb-1 shadow-sm">
          <svg
            className="w-5 h-5 text-neutral-100"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
            />
          </svg>
        </div>
        <p className="font-display text-[10px] font-bold tracking-[0.28em] uppercase text-neutral-400 m-0">
          Atelier Security Verification
        </p>
        <h2 className="font-serif text-2xl sm:text-3xl font-normal text-neutral-900 m-0">
          Check Your Email
        </h2>
        <p className="font-body text-xs sm:text-sm text-neutral-600 max-w-sm mx-auto leading-relaxed m-0">
          {purpose === 'reset' ? 'Enter the 6-digit reset code sent to ' : 'We have sent a 6-digit security code to '}
          <strong className="text-neutral-900 font-semibold">{maskedEmail}</strong>.
          Please inspect your inbox or spam folder and enter the code below.
        </p>
      </div>

      {/* Delivery Notice / Feedback (Production only) */}
      {!devPasscode && deliveryNotice && (
        <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-700 text-xs font-body text-center leading-relaxed">
          {deliveryNotice}
        </div>
      )}

      {/* Success Notification (Production only) */}
      {!devPasscode && successMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-body text-left flex items-start gap-2.5">
          <span className="font-bold text-emerald-600 mt-0.5">✓</span>
          <span>{successMessage}</span>
        </div>
      )}

      {/* Error Notification */}
      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-body text-left flex items-start gap-2.5 animate-shake">
          <span className="font-bold text-rose-600 mt-0.5">✕</span>
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Dev Environment Notice: Shown only when no transactional email provider is configured */}
      {devPasscode && (
        <div className="p-4 rounded-xl bg-amber-50/95 border border-amber-300/80 text-amber-950 text-xs font-body text-left space-y-2.5 animate-fadeIn shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-amber-950 flex items-center gap-1.5 text-xs">
              <span className="text-amber-600 font-bold">⚠️</span>
              <span>Email Provider Not Connected in .env</span>
            </span>
            <button
              type="button"
              onClick={() => {
                const chars = devPasscode.slice(0, 6).split('');
                setDigits(chars);
                setTimeout(() => {
                  formRef.current?.requestSubmit();
                }, 120);
              }}
              className="text-[10px] font-display uppercase tracking-wider font-bold bg-amber-950 hover:bg-black text-white px-2.5 py-1 rounded-md cursor-pointer transition-colors shadow-xs"
            >
              Auto-Fill & Verify
            </button>
          </div>
          <p className="text-[11px] text-amber-900 leading-relaxed m-0">
            A real email could not be sent to your inbox because <code className="bg-amber-100/90 px-1 py-0.5 rounded font-mono font-bold text-amber-950">RESEND_API_KEY</code> or <code className="bg-amber-100/90 px-1 py-0.5 rounded font-mono font-bold text-amber-950">KLAVIYO_PRIVATE_KEY</code> is not yet added to your <code className="bg-amber-100/90 px-1 py-0.5 rounded font-mono font-bold text-amber-950">.env</code> file.
          </p>
          <div className="pt-1 flex items-center justify-between border-t border-amber-200/80">
            <span className="text-[11px] text-amber-800 font-medium">Test Passcode:</span>
            <span className="font-mono font-bold text-base tracking-[0.2em] text-neutral-900 bg-white px-3 py-1 rounded-lg border border-amber-200 select-all shadow-xs">
              {devPasscode}
            </span>
          </div>
        </div>
      )}

      {/* Form: Submits all 6 digits */}
      <Form
        ref={formRef}
        method="POST"
        action="/account"
        className="space-y-6"
      >
        <input
          type="hidden"
          name="intent"
          value={
            purpose === 'signup'
              ? 'verify_signup_otp'
              : purpose === 'reset'
              ? 'verify_reset_otp'
              : 'verify_login_otp'
          }
        />
        <input type="hidden" name="otpCode" value={fullCode} />

        {/* 6 Individual Interactive Digit Input Boxes */}
        <div className="flex items-center justify-center gap-2 sm:gap-3 py-2">
          {digits.map((digit, i) => (
            <input
              key={OTP_SLOTS[i]}
              ref={(el) => {
                inputRefs.current[i] = el;
              }}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={1}
              autoComplete={i === 0 ? 'one-time-code' : 'off'}
              value={digit}
              onChange={(e) => handleChange(i, e)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              onPaste={handlePaste}
              className={`w-11 h-14 sm:w-13 sm:h-16 text-center text-xl sm:text-2xl font-mono font-bold rounded-xl border transition-all outline-none ${
                digit
                  ? 'border-neutral-900 bg-white text-neutral-900 shadow-sm'
                  : 'border-neutral-300 bg-neutral-50/60 text-neutral-900 focus:border-neutral-900 focus:bg-white focus:ring-1 focus:ring-neutral-900'
              }`}
            />
          ))}
        </div>

        {/* Primary Verification Button */}
        <button
          type="submit"
          disabled={!isComplete || isSubmitting}
          className="w-full py-3.5 px-4 rounded-xl font-display text-xs font-semibold tracking-widest uppercase transition-all duration-200 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-md hover:shadow-lg active:scale-[0.99] flex items-center justify-center gap-2"
          style={{backgroundColor: '#111827', color: '#ffffff'}}
        >
          {isSubmitting ? (
            <span className="inline-flex items-center gap-2">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              Verifying Code...
            </span>
          ) : (
            <span>
              {purpose === 'reset'
                ? 'Verify Code & Reset Password →'
                : purpose === 'signup'
                ? 'Verify & Create Account →'
                : 'Verify & Sign In →'}
            </span>
          )}
        </button>
      </Form>

      {/* Resend & Change Email Actions */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-neutral-200/80 text-xs font-body">
        {/* Resend Timer or Resend Form */}
        <div>
          {countdown > 0 ? (
            <span className="text-neutral-500 font-display text-[11px] tracking-wider uppercase">
              Resend code in <strong className="text-neutral-900 font-mono">{countdown}s</strong>
            </span>
          ) : (
            <Form method="POST" action="/account" className="inline m-0 p-0">
              <input type="hidden" name="intent" value="resend_otp" />
              <button
                type="submit"
                disabled={isSubmitting}
                onClick={() => setCountdown(60)}
                className="font-display text-[11px] font-semibold tracking-wider uppercase text-neutral-900 hover:underline cursor-pointer bg-transparent border-0 p-0"
              >
                Resend Passcode →
              </button>
            </Form>
          )}
        </div>

        {/* Change Email / Return Form */}
        <Form method="POST" action="/account" className="inline m-0 p-0">
          <input type="hidden" name="intent" value="cancel_otp" />
          <button
            type="submit"
            onClick={onCancel}
            className="text-[11px] text-neutral-500 hover:text-neutral-900 hover:underline cursor-pointer bg-transparent border-0 p-0 transition-colors"
          >
            Use a different email ↩
          </button>
        </Form>
      </div>
    </div>
  );
}
