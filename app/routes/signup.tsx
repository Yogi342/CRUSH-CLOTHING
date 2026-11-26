import {redirect} from 'react-router';
import type {Route} from './+types/signup';

export async function loader() {
  return redirect('/account?tab=signup');
}

export async function action({request}: Route.ActionArgs) {
  return redirect('/account?tab=signup');
}

export default function SignupRoute() {
  return null;
}
