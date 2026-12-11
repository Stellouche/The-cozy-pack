import {createBookingHandler} from '@/lib/server/booking-handler';
import {bookingSettings} from '@/lib/server/booking-settings';
import {createBookingTransport} from '@/lib/server/booking-smtp';

export const runtime = 'nodejs';

const settings = bookingSettings();

async function verifyTurnstile(token: string) {
  if (!settings?.secret) return false;
  const result = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({secret: settings.secret, response: token}),
    signal: AbortSignal.timeout(6000),
    cache: 'no-store',
  });
  if (!result.ok) return false;
  const verification = await result.json();
  return verification.success === true && verification.action === 'booking' &&
    verification.hostname === settings.hostname;
}

export const POST = createBookingHandler(settings && {
  origin: settings.origin,
  host: settings.host,
  verify: settings.mode.kind === 'public' ? verifyTurnstile : undefined,
  send: createBookingTransport(settings.smtp),
});
