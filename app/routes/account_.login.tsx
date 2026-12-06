import {redirect} from 'react-router';

/**
 * Always keep customers on our custom website login/signup flow
 * instead of redirecting to Shopify's hosted shopify.com login page.
 */
export async function loader() {
  return redirect('/account?tab=login');
}
