// Password gate for this prototype (Vercel Routing Middleware).
//
// Visitors without a valid session see an in-page password screen (plain
// HTML form, no JavaScript needed, so it works on every mobile browser).
// The form posts to /__gate/login, where the password is checked here on the
// server against the SITE_PASSWORD environment variable. On success the
// browser gets an HttpOnly session cookie and is sent back to the page it
// asked for. The password itself never reaches client code.
//
// The cookie holds an HMAC of SITE_PASSWORD, so changing SITE_PASSWORD in
// Vercel signs everyone out. If SITE_PASSWORD is missing, the site stays locked.

// The page stays gated; the suit photos and logo (public product images) are served
// without it, so they can't fail separately from the page.
export const config = { matcher: '/((?!suits/|mw-logo\\.svg).*)' };

const NOINDEX = 'noindex, nofollow, noarchive';
const COOKIE = 'tbi_gate';
const LOGIN_PATH = '/__gate/login';
const LOGOUT_PATH = '/__gate/logout';
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function sessionToken(password) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(password), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode('tbi-prototype-session-v1'));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function readCookie(request, name) {
  const header = request.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > -1 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return '';
}

// Only allow redirects back to a path on this site (no open redirects).
function safeNext(value) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return '/';
  if (value.startsWith('/__gate/')) return '/';
  return value;
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

const baseHeaders = { 'X-Robots-Tag': NOINDEX, 'Cache-Control': 'no-store' };

function loginPage({ next, error }) {
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow, noarchive">
<meta name="color-scheme" content="light">
<title>Password required</title>
<style>
  *, *::before, *::after { box-sizing: border-box; }
  html, body { margin: 0; min-height: 100%; background: #fff; color: #232323; }
  body {
    font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    display: flex; align-items: center; justify-content: center;
    min-height: 100vh; min-height: 100dvh; padding: 24px;
    -webkit-text-size-adjust: 100%;
  }
  main { width: 100%; max-width: 360px; }
  h1 {
    font-family: Georgia, "Times New Roman", serif; font-weight: 400;
    font-size: 28px; line-height: 1.2; margin: 0 0 8px;
  }
  p.lead { margin: 0 0 28px; color: #747474; font-size: 15px; line-height: 1.5; }
  label { display: block; font-size: 14px; font-weight: 500; margin-bottom: 8px; color: #3a3a3a; }
  input[type=password] {
    display: block; width: 100%; height: 48px; padding: 0 14px;
    font: inherit; font-size: 16px; /* 16px stops mobile zoom-on-focus */
    color: #232323; background: #fff;
    border: 1px solid #c9c9c9; border-radius: 4px; outline: none;
    -webkit-appearance: none; appearance: none;
  }
  input[type=password]:focus { border-color: #232323; box-shadow: 0 0 0 1px #232323; }
  input[aria-invalid=true] { border-color: #b00020; }
  input[aria-invalid=true]:focus { box-shadow: 0 0 0 1px #b00020; }
  .error {
    display: flex; gap: 8px; align-items: flex-start;
    margin: 10px 0 0; color: #b00020; font-size: 14px; line-height: 1.4;
  }
  .error svg { flex: none; margin-top: 1px; }
  button {
    display: block; width: 100%; height: 48px; margin-top: 20px;
    font: inherit; font-size: 16px; font-weight: 500; letter-spacing: 0.02em;
    color: #fff; background: #232323; border: 0; border-radius: 4px; cursor: pointer;
    -webkit-appearance: none; appearance: none;
  }
  button:hover { background: #000; }
  button:focus-visible { outline: 2px solid #232323; outline-offset: 2px; }
</style>
</head>
<body>
<main>
  <h1>This preview is private</h1>
  <p class="lead">Enter the password you were given to continue.</p>
  <form method="post" action="${LOGIN_PATH}" novalidate>
    <input type="hidden" name="next" value="${escapeHtml(next)}">
    <label for="password">Password</label>
    <input id="password" name="password" type="password" autocomplete="current-password"
      autocapitalize="off" autocorrect="off" spellcheck="false" required autofocus
      ${error ? 'aria-invalid="true" aria-describedby="error"' : ''}>
    ${error ? `<p id="error" class="error" role="alert"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 4.5v4.5M8 11v.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg><span>${escapeHtml(error)}</span></p>` : ''}
    <button type="submit">Continue</button>
  </form>
</main>
</body>
</html>`;
  return new Response(html, {
    status: error ? 401 : 200,
    headers: { ...baseHeaders, 'Content-Type': 'text/html; charset=utf-8' },
  });
}

function cookieHeader(value, maxAge) {
  return `${COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}

export default async function middleware(request) {
  const password = process.env.SITE_PASSWORD;
  if (!password) {
    return new Response('This site is locked: no password is configured.', {
      status: 503,
      headers: baseHeaders,
    });
  }

  const url = new URL(request.url);
  const expected = await sessionToken(password);

  if (url.pathname === LOGOUT_PATH) {
    return new Response(null, {
      status: 303,
      headers: { ...baseHeaders, Location: '/', 'Set-Cookie': cookieHeader('', 0) },
    });
  }

  if (url.pathname === LOGIN_PATH) {
    if (request.method !== 'POST') {
      return Response.redirect(new URL('/', url), 303);
    }
    let supplied = '';
    let next = '/';
    try {
      const form = await request.formData();
      supplied = String(form.get('password') || '');
      next = safeNext(String(form.get('next') || '/'));
    } catch {
      // unreadable body: treat as an empty password
    }
    if (!supplied) {
      return loginPage({ next, error: 'Please enter the password.' });
    }
    if (!safeEqual(supplied, password)) {
      return loginPage({ next, error: 'That password isn’t right. Check it and try again.' });
    }
    return new Response(null, {
      status: 303,
      headers: { ...baseHeaders, Location: next, 'Set-Cookie': cookieHeader(expected, MAX_AGE) },
    });
  }

  if (safeEqual(readCookie(request, COOKIE), expected)) return; // signed in: let it through

  // Not signed in: show the password screen in place of the requested page.
  return loginPage({ next: safeNext(url.pathname + url.search), error: '' });
}
