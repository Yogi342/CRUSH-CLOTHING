import {redirect} from 'react-router';
import type {Route} from './+types/login';

export async function loader() {
  return redirect('/account?tab=login');
}

export async function action({request}: Route.ActionArgs) {
  return redirect('/account?tab=login');
}

export default function LoginRoute() {
  return null;
}
