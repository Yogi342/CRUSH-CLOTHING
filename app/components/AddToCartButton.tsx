import {type FetcherWithComponents} from 'react-router';
import {CartForm, type OptimisticCartLineInput} from '@shopify/hydrogen';

export function AddToCartButton({
  analytics,
  children,
  disabled,
  lines,
  onClick,
}: {
  analytics?: unknown;
  children: React.ReactNode;
  disabled?: boolean;
  lines: Array<OptimisticCartLineInput>;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <CartForm route="/cart" inputs={{lines}} action={CartForm.ACTIONS.LinesAdd}>
      {(fetcher: FetcherWithComponents<any>) => {
        const isSubmitting = fetcher.state !== 'idle';
        const errorMsg =
          fetcher.data?.errors?.[0]?.message || fetcher.data?.error || null;
        return (
          <>
            <input
              name="analytics"
              type="hidden"
              value={JSON.stringify(analytics)}
            />
            <button
              type="submit"
              onClick={onClick}
              disabled={disabled ?? isSubmitting}
              aria-busy={isSubmitting}
              className="w-full block bg-transparent border-0 p-0 m-0 cursor-pointer disabled:cursor-not-allowed group focus-visible:outline-2 focus-visible:outline-[var(--color-ink)]"
            >
              {children}
            </button>
            {errorMsg && (
              <p
                role="alert"
                className="mt-1.5 text-xs font-body text-rose-600 m-0"
              >
                {errorMsg}
              </p>
            )}
          </>
        );
      }}
    </CartForm>
  );
}
