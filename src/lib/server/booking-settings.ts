import 'server-only';

import {z} from 'zod';
import type {BookingMode} from '../booking-result';

export function bookingSettings() {
  const {SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_APP_PASSWORD, BOOKING_RECIPIENT, BOOKING_ORIGIN,
    BOOKING_LOCAL_LIVE, BOOKING_PUBLIC_LIVE, TURNSTILE_SITE_KEY, TURNSTILE_SECRET_KEY} = process.env;
  const validEmail = z.email();
  if (!SMTP_HOST || !SMTP_APP_PASSWORD?.trim() || !validEmail.safeParse(SMTP_USER).success ||
      !validEmail.safeParse(BOOKING_RECIPIENT).success || (SMTP_PORT !== '465' && SMTP_PORT !== '587')) return null;
  let url: URL;
  try {
    url = new URL(BOOKING_ORIGIN ?? '');
    if (url.origin !== BOOKING_ORIGIN) return null;
  } catch {
    return null;
  }

  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  const local = BOOKING_LOCAL_LIVE === '1' && loopback && (url.protocol === 'http:' || url.protocol === 'https:');
  const publicMode = BOOKING_PUBLIC_LIVE === '1' && !loopback && url.protocol === 'https:' &&
    TURNSTILE_SITE_KEY && TURNSTILE_SECRET_KEY;
  if (!local && !publicMode) return null;

  const mode: BookingMode = publicMode && TURNSTILE_SITE_KEY
    ? {kind: 'public', siteKey: TURNSTILE_SITE_KEY}
    : {kind: 'local'};

  return {
    origin: url.origin, host: url.host, hostname: url.hostname, mode,
    secret: mode.kind === 'public' ? TURNSTILE_SECRET_KEY : undefined,
    smtp: {
      host: SMTP_HOST, port: Number(SMTP_PORT), user: validEmail.parse(SMTP_USER),
      password: SMTP_APP_PASSWORD.trim(), recipient: validEmail.parse(BOOKING_RECIPIENT),
    },
  };
}
