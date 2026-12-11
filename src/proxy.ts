import createMiddleware from 'next-intl/middleware';
import type {NextRequest} from 'next/server';
import {routing} from '@/i18n/routing';
import {publicRequest} from '@/lib/site-config';

const localize = createMiddleware(routing);

export default function proxy(request: NextRequest) {
  const response = localize(request);
  if (!publicRequest(request.headers.get('host')) || /(?:^|\/)booking\/?$/.test(request.nextUrl.pathname)) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  return response;
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
