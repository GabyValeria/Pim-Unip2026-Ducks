import { NextResponse, type NextRequest } from 'next/server';

/**
 * Content-Security-Policy com nonce por requisição.
 * Só scripts do próprio site (com o nonce) e o Google Analytics (carregado depois do
 * consentimento) podem rodar. Isso reduz muito o estrago de um eventual XSS.
 */
export function middleware(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const dev = process.env.NODE_ENV === 'development';
  const api = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
  const google = 'https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com';

  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${google}`,
    "font-src 'self' data:",
    `connect-src 'self' ${api} ${google}${dev ? ' ws:' : ''}`.replace(/\s+/g, ' ').trim(),
    "frame-src 'none'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'"
  ].join('; ');

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set('Content-Security-Policy', csp);
  return response;
}

export const config = {
  matcher: [
    {
      source: '/((?!api|_next/static|_next/image|assets|favicon.png).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' }
      ]
    }
  ]
};
