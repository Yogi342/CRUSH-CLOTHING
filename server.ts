import * as serverBuild from 'virtual:react-router/server-build';
import {createRequestHandler, storefrontRedirect} from '@shopify/hydrogen';
import {createHydrogenRouterContext} from '~/lib/context';
import {checkRateLimit} from '~/lib/security.server';

/**
 * Export a fetch handler in module format.
 */
export default {
  async fetch(
    request: Request,
    env: Env,
    executionContext: ExecutionContext,
  ): Promise<Response> {
    try {
      // Enforce strict Origin verification and rate limiting on state-altering requests (CSRF mitigation)
      if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(request.method.toUpperCase())) {
        const rateCheck = checkRateLimit(request, {
          prefix: 'mutation',
          limit: 60,
          windowSeconds: 60,
        });
        if (!rateCheck.allowed) {
          try {
            await request.arrayBuffer();
          } catch (_err) {
            // Drain stream safely
          }
          return new Response(
            'Too Many Requests: Rate limit exceeded. Please wait a moment before trying again.',
            {
              status: 429,
              headers: {
                'Retry-After': String(rateCheck.retryAfter || 60),
                'Content-Type': 'text/plain',
              },
            },
          );
        }

        const origin = request.headers.get('Origin');
        const host = request.headers.get('Host');
        if (host && origin) {
          try {
            const originHost = new URL(origin).host;
            if (
              originHost !== host &&
              !originHost.includes('localhost') &&
              !originHost.includes('127.0.0.1')
            ) {
              try {
                await request.arrayBuffer();
              } catch (_err) {
                // Drain stream safely
              }
              return new Response(
                'Forbidden: Cross-Origin Request Blocked by CRUSH Security Policy',
                {status: 403},
              );
            }
          } catch {
            try {
              await request.arrayBuffer();
            } catch (_err) {
              // Drain stream safely
            }
            return new Response('Bad Request: Invalid Origin Header', {
              status: 400,
            });
          }
        }
      }

      const resolvedEnv: Env = {
        ...process.env,
        ...env,
        SESSION_SECRET:
          env?.SESSION_SECRET ||
          process.env?.SESSION_SECRET ||
          '',
        PUBLIC_STORE_DOMAIN:
          env?.PUBLIC_STORE_DOMAIN ||
          process.env?.PUBLIC_STORE_DOMAIN ||
          'kvzpxt-t5.myshopify.com',
        PUBLIC_CHECKOUT_DOMAIN:
          env?.PUBLIC_CHECKOUT_DOMAIN ||
          process.env?.PUBLIC_CHECKOUT_DOMAIN ||
          'kvzpxt-t5.myshopify.com',
        PUBLIC_STOREFRONT_API_TOKEN:
          env?.PUBLIC_STOREFRONT_API_TOKEN ||
          process.env?.PUBLIC_STOREFRONT_API_TOKEN ||
          '',
        PRIVATE_STOREFRONT_API_TOKEN:
          env?.PRIVATE_STOREFRONT_API_TOKEN ||
          process.env?.PRIVATE_STOREFRONT_API_TOKEN ||
          '',
        PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID:
          env?.PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID ||
          process.env?.PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID ||
          'cc4daa60-5658-4837-aba2-a8590362e399',
        PUBLIC_CUSTOMER_ACCOUNT_API_URL:
          env?.PUBLIC_CUSTOMER_ACCOUNT_API_URL ||
          process.env?.PUBLIC_CUSTOMER_ACCOUNT_API_URL ||
          'https://shopify.com/84443594861',
        PUBLIC_STOREFRONT_ID: env?.PUBLIC_STOREFRONT_ID || '',
        SHOP_ID: env?.SHOP_ID || '',
      };

      const hydrogenContext = await createHydrogenRouterContext(
        request,
        resolvedEnv,
        executionContext,
      );

      /**
       * Create a Hydrogen request handler that internally
       * delegates to React Router for routing and rendering.
       */
      const handleRequest = createRequestHandler({
        build: serverBuild,
        mode: process.env.NODE_ENV,
        getLoadContext: () => hydrogenContext,
      });

      const response = await handleRequest(request);

      if (hydrogenContext.session.isPending) {
        response.headers.append(
          'Set-Cookie',
          await hydrogenContext.session.commit(),
        );
      }

      // Universal security headers on all responses
      response.headers.set('X-Content-Type-Options', 'nosniff');
      response.headers.set('X-Frame-Options', 'DENY');
      response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
      response.headers.set('X-Permitted-Cross-Domain-Policies', 'none');
      if (process.env.NODE_ENV === 'production') {
        response.headers.set(
          'Strict-Transport-Security',
          'max-age=63072000; includeSubDomains; preload',
        );
      }

      if (response.status === 404) {
        /**
         * Check for redirects only when there's a 404 from the app.
         * If the redirect doesn't exist, then `storefrontRedirect`
         * will pass through the 404 response.
         */
        return storefrontRedirect({
          request,
          response,
          storefront: hydrogenContext.storefront,
        });
      }

      return response;
    } catch (error) {
      console.error(error);
      return new Response('An unexpected error occurred', {status: 500});
    }
  },
};
