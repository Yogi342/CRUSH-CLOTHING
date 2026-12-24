import {useLoaderData, data, Link, type HeadersFunction} from 'react-router';
import type {Route} from './+types/cart';
import type {CartQueryDataReturn} from '@shopify/hydrogen';
import {CartForm} from '@shopify/hydrogen';
import {CartMain} from '~/components/CartMain';
import {validateSameOrigin, safeRedirect} from '~/lib/security.server';
import {buildSeoMeta} from '~/lib/seo';

export const meta: Route.MetaFunction = () =>
  buildSeoMeta({
    title: 'CRUSH CLOTHING | Shopping Bag',
    description: 'Review your CRUSH CLOTHING shopping bag before checkout.',
    noIndex: true,
  });

export const headers: HeadersFunction = ({actionHeaders}) => actionHeaders;

export async function action({request, context}: Route.ActionArgs) {
  validateSameOrigin(request);
  const {cart, session, storefront} = context;

  const formData = await request.formData();

  const {action, inputs} = CartForm.getFormInput(formData);

  if (!action) {
    return data({error: 'No cart action provided'}, {status: 400});
  }

  let status = 200;
  let result: CartQueryDataReturn;

  switch (action) {
    case CartForm.ACTIONS.LinesAdd: {
      result = await cart.addLines(inputs.lines);
      const customUser = session?.get('customUser') as {email?: string} | undefined;
      const loggedInEmail = customUser?.email?.trim();
      const targetCountry = storefront?.i18n?.country;
      if (
        result?.cart?.id &&
        ((loggedInEmail && result.cart?.buyerIdentity?.email !== loggedInEmail) ||
          (targetCountry && result.cart?.buyerIdentity?.countryCode !== targetCountry))
      ) {
        const identityRes = await cart
          .updateBuyerIdentity({
            ...(loggedInEmail ? {email: loggedInEmail} : {}),
            ...(targetCountry ? {countryCode: targetCountry} : {}),
          })
          .catch(() => null);
        if (identityRes?.cart) {
          result = identityRes;
        }
      }
      break;
    }
    case CartForm.ACTIONS.LinesUpdate:
      result = await cart.updateLines(inputs.lines);
      break;
    case CartForm.ACTIONS.LinesRemove:
      result = await cart.removeLines(inputs.lineIds);
      break;
    case CartForm.ACTIONS.DiscountCodesUpdate: {
      const formDiscountCode = inputs.discountCode;

      // User inputted discount code
      const discountCodes = (
        formDiscountCode ? [formDiscountCode] : []
      ) as string[];

      // Combine discount codes already applied on cart
      discountCodes.push(...inputs.discountCodes);

      result = await cart.updateDiscountCodes(discountCodes);
      break;
    }
    case CartForm.ACTIONS.GiftCardCodesAdd: {
      const formGiftCardCode = inputs.giftCardCode;

      const giftCardCodes = (
        formGiftCardCode ? [formGiftCardCode] : []
      ) as string[];

      result = await cart.addGiftCardCodes(giftCardCodes);
      break;
    }
    case CartForm.ACTIONS.GiftCardCodesRemove: {
      const appliedGiftCardIds = inputs.giftCardCodes as string[];
      result = await cart.removeGiftCardCodes(appliedGiftCardIds);
      break;
    }
    case CartForm.ACTIONS.BuyerIdentityUpdate: {
      result = await cart.updateBuyerIdentity({
        ...inputs.buyerIdentity,
      });
      break;
    }
    default:
      return data({error: `${action} cart action is not defined`}, {status: 400});
  }

  const cartId = result?.cart?.id;
  const headers = cartId ? cart.setCartId(result.cart.id) : new Headers();
  const {cart: cartResult, errors, warnings} = result;
  if (Array.isArray(errors) && errors.length > 0 && status === 200) {
    status = 400;
  }

  const redirectTo = formData.get('redirectTo') ?? null;
  if (typeof redirectTo === 'string') {
    status = 303;
    headers.set('Location', safeRedirect(redirectTo, '/cart'));
  }

  return data(
    {
      cart: cartResult,
      errors,
      warnings,
      analytics: {
        cartId,
      },
    },
    {status, headers},
  );
}

export async function loader({context}: Route.LoaderArgs) {
  const {cart, session, storefront} = context;
  return await cart.get();
}

export default function Cart() {
  const cart = useLoaderData<typeof loader>();

  return (
    <div className="crush-cart-page bg-[var(--color-ivory)] text-[var(--color-ink)] min-h-[75vh] py-12 sm:py-20 border-b border-[var(--color-stone)]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="border-b border-[var(--color-stone)] pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="font-display text-[10px] font-semibold tracking-[0.25em] text-[var(--color-ink)]/50 uppercase block mb-1">
              Atelier Checkout · Drop 01
            </span>
            <h1 className="font-display font-bold text-3xl sm:text-5xl tracking-[0.06em] uppercase text-[var(--color-ink)] m-0">
              Shopping Bag
            </h1>
          </div>
          <Link
            to="/collections/all"
            className="font-display text-xs font-semibold tracking-widest uppercase text-[var(--color-ink)] hover:underline no-underline"
          >
            ← Continue Browsing
          </Link>
        </div>
        <CartMain layout="page" cart={cart ?? null} />
      </div>
    </div>
  );
}
