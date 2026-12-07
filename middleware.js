// Password gate for this prototype (Vercel Routing Middleware).
// Every request must send HTTP Basic auth whose password matches the
// SITE_PASSWORD environment variable set in the Vercel project settings.
// Any username is accepted. If SITE_PASSWORD is missing, the site stays locked.

export const config = { matcher: '/:path*' };

const NOINDEX = 'noindex, nofollow, noarchive';

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export default function middleware(request) {
  const password = process.env.SITE_PASSWORD;
  if (!password) {
    return new Response('This site is locked: no password is configured.', {
      status: 503,
      headers: { 'X-Robots-Tag': NOINDEX, 'Cache-Control': 'no-store' },
    });
  }

  const header = request.headers.get('authorization') || '';
  const [scheme, encoded] = header.split(' ');
  if (scheme === 'Basic' && encoded) {
    try {
      const decoded = atob(encoded);
      const supplied = decoded.slice(decoded.indexOf(':') + 1);
      if (safeEqual(supplied, password)) return; // let the request through
    } catch {
      // malformed header: fall through to the prompt
    }
  }

  return new Response('Password required.', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="TBI prototype", charset="UTF-8"',
      'X-Robots-Tag': NOINDEX,
      'Cache-Control': 'no-store',
    },
  });
}
