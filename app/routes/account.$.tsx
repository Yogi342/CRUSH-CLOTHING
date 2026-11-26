import {redirect} from 'react-router';
import type {Route} from './+types/account.$';

// Fallback wild card for unhandled routes in the account section
export async function loader({context}: Route.LoaderArgs) {
  const hasSessionUser = Boolean(
    context.session.get('isDemoClient') || context.session.get('customUser'),
  );

  if (hasSessionUser) {
    return redirect('/account/orders');
  }

  try {
    const isLoggedIn = await context.customerAccount.isLoggedIn().catch(() => false);
    if (isLoggedIn) {
      return redirect('/account/orders');
    }
  } catch {
    // Ignore error and fall back to sign-in view
  }

  return redirect('/account');
}
