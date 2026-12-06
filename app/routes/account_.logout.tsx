import {redirect} from 'react-router';
import type {Route} from './+types/account_.logout';

export async function loader() {
  return redirect('/account');
}

export async function action({context}: Route.ActionArgs) {
  context.session.unset('isDemoClient');
  context.session.unset('customUser');
  context.session.unset('pendingOtp');
  context.session.unset('verifiedReset');
  const cookie = await context.session.commit();

  return redirect('/account?tab=login', {
    headers: {
      'Set-Cookie': cookie,
    },
  });
}
