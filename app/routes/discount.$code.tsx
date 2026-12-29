import {redirect} from 'react-router';
import type {Route} from './+types/discount.$code';
import {BESTIE_DISCOUNT_CODE, BESTIE_TTL_MS} from '~/lib/bestie';

/**
 * Automatically applies a discount found on the url
 * If a cart exists it's updated with the discount, otherwise a cart is created with the discount already applied
 *
 * @example
 * Example path applying a discount and optional redirecting (defaults to the home page)
 * ```js
 * /discount/FREESHIPPING?redirect=/products
 * ```
 */
export async function loader({request, context, params}: Route.LoaderArgs) {
  const {cart, session} = context;
  const {code} = params;

  const url = new URL(request.url);
  const searchParams = new URLSearchParams(url.search);
  let redirectParam =
    searchParams.get('redirect') || searchParams.get('return_to') || '/';

  if (redirectParam.includes('//') || !redirectParam.startsWith('/')) {
    // Avoid redirecting to external URLs to prevent phishing attacks
    redirectParam = '/';
  }

  const rawExp = searchParams.get('exp');
  const rawBestie = (searchParams.get('bestie') || '').trim().slice(0, 120);

  searchParams.delete('redirect');
  searchParams.delete('return_to');
  searchParams.delete('exp');
  searchParams.delete('bestie');

  const isBestieCode =
    Boolean(code) && code!.toUpperCase() === BESTIE_DISCOUNT_CODE;

  if (isBestieCode) {
    const expNum = rawExp ? Number(rawExp) : Date.now() + BESTIE_TTL_MS;
    const isValidFuture = rawExp
      ? Number.isFinite(expNum) &&
        expNum > Date.now() &&
        expNum <= Date.now() + BESTIE_TTL_MS + 60_000
      : true;

    if (!isValidFuture) {
      session.unset('bestiePass');
      searchParams.set('bestie_status', 'expired');
      const query = searchParams.toString();
      const headers = new Headers();
      if (session.isPending) {
        headers.append('Set-Cookie', await session.commit());
      }
      return redirect(`${redirectParam}${query ? `?${query}` : ''}`, {
        status: 303,
        headers,
      });
    }

    const result = await cart.updateDiscountCodes([code!]);
    const headers = cart.setCartId(result.cart.id);

    if (rawBestie && result.cart?.id) {
      await cart
        .updateAttributes([
          {key: 'Bestie Referrer', value: rawBestie},
          {key: 'Bestie Pass Expires', value: new Date(expNum).toISOString()},
        ])
        .catch(() => null);
    }

    session.set('bestiePass', {
      code: BESTIE_DISCOUNT_CODE,
      referrer: rawBestie || null,
      expiresAt: expNum,
    });
    headers.append('Set-Cookie', await session.commit());

    searchParams.set('bestie_status', 'active');
    const query = searchParams.toString();
    return redirect(`${redirectParam}${query ? `?${query}` : ''}`, {
      status: 303,
      headers,
    });
  }

  const query = searchParams.toString();
  const redirectUrl = `${redirectParam}${query ? `?${query}` : ''}`;

  if (!code) {
    return redirect(redirectUrl);
  }

  const result = await cart.updateDiscountCodes([code]);
  const headers = cart.setCartId(result.cart.id);

  // Using set-cookie on a 303 redirect will not work if the domain origin have port number (:3000)
  // If there is no cart id and a new cart id is created in the progress, it will not be set in the cookie
  // on localhost:3000
  return redirect(redirectUrl, {
    status: 303,
    headers,
  });
}
