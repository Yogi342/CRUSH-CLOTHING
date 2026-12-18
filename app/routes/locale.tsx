import {redirect} from 'react-router';
import type {CountryCode} from '@shopify/hydrogen/storefront-api-types';
import type {Route} from './+types/locale';
import {safeRedirect, validateSameOrigin} from '~/lib/security.server';

const ALLOWED_COUNTRIES = new Set<CountryCode>(['US', 'GB', 'CA']);

export async function loader() {
  return redirect('/');
}

/**
 * Updates active buyer country/currency in session, cookie, and Shopify Cart buyerIdentity,
 * then redirects cleanly back to the current storefront page so @inContext refreshes prices.
 */
export async function action({request, context}: Route.ActionArgs) {
  validateSameOrigin(request);

  const formData = await request.formData();
  const rawCountry = (formData.get('country')?.toString() || 'US')
    .trim()
    .toUpperCase();
  const country: CountryCode = ALLOWED_COUNTRIES.has(rawCountry as CountryCode)
    ? (rawCountry as CountryCode)
    : 'US';
  const redirectTo = safeRedirect(
    formData.get('redirectTo')?.toString() || '/',
    '/',
  );

  context.session.set('country', country);
  const headers = new Headers();

  const existingCart = await context.cart.get().catch(() => null);
  if (existingCart?.id) {
    const result = await context.cart
      .updateBuyerIdentity({countryCode: country})
      .catch(() => null);
    if (result?.cart?.id) {
      const cartHeaders = context.cart.setCartId(result.cart.id);
      const setCookie = cartHeaders.get('Set-Cookie');
      if (setCookie) headers.append('Set-Cookie', setCookie);
    }
  }

  headers.append('Set-Cookie', await context.session.commit());

  const isHttps = new URL(request.url).protocol === 'https:';
  headers.append(
    'Set-Cookie',
    `crush_country=${country}; Path=/; Max-Age=31536000; SameSite=Lax${isHttps ? '; Secure' : ''}`,
  );

  return redirect(redirectTo, {headers});
}
