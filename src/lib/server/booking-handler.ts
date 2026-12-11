import {createHash, randomBytes, randomUUID} from 'node:crypto';
import type {Locale} from 'next-intl';
import {bookingEstimate, bookingPayload, bookingToday, type BookingDraft, type BookingLanguage} from '../booking';
import type {BookingResult} from '../booking-result';
import {bookingSchema} from './booking-schema';

type Received = Extract<BookingResult, {ok: true}>;
export type BookingDelivery = {
  id: string;
  draft: BookingDraft & {communicationLanguage: BookingLanguage};
  websiteLanguage: Locale;
  reference: string;
  receivedAt: Date;
  estimate: ReturnType<typeof bookingEstimate>;
};
type Settings = {
  origin: string;
  host: string;
  verify?: (token: string) => Promise<boolean>;
  send: (kind: 'admin' | 'customer', booking: BookingDelivery) => Promise<void>;
};

const bodyLimit = 24 * 1024;
const hour = 3600000;
const digest = (value: string) => createHash('sha256').update(value).digest('hex');
const response = (result: BookingResult, status = 200) =>
  Response.json(result, {status, headers: {'Cache-Control': 'no-store'}});
const failure = (code: Extract<BookingResult, {ok: false}>['code'], status: number) => response({ok: false, code}, status);

class BodyTooLarge extends Error {}

async function readJson(request: Request) {
  const size = request.headers.get('content-length');
  if (size && Number(size) > bodyLimit) throw new BodyTooLarge();
  if (!request.body) throw new Error('Empty request');

  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', {fatal: true});
  let bytes = 0;
  let json = '';
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > bodyLimit) {
        void reader.cancel().catch(() => {});
        throw new BodyTooLarge();
      }
      json += decoder.decode(value, {stream: true});
    }
    return JSON.parse(json + decoder.decode()) as unknown;
  } finally {
    reader.releaseLock();
  }
}

export function createBookingHandler(settings: Settings | null, clock = () => new Date()) {
  const addresses = new Map<string, {hits: number; expires: number}>();
  const requests = new Map<string, {fingerprint: string; expires: number; result?: Received}>();
  let windowStart = 0;
  let attempts = 0;

  return async function post(request: Request) {
    if (!settings) return failure('unavailable', 503);
    const site = request.headers.get('sec-fetch-site');
    if (request.headers.get('origin') !== settings.origin || request.headers.get('host') !== settings.host ||
      (site && site !== 'same-origin')) return failure('origin', 403);
    if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return failure('invalid', 415);
    }

    const receivedAt = clock();
    const now = receivedAt.getTime();
    if (now - windowStart >= 15 * 60000) {
      windowStart = now;
      attempts = 0;
    }
    if (++attempts > 45) return failure('rateLimit', 429);
    for (const [key, entry] of addresses) if (entry.expires <= now) addresses.delete(key);
    for (const [key, entry] of requests) if (entry.expires <= now) requests.delete(key);

    let body: unknown;
    try {
      body = await readJson(request);
    } catch (error) {
      return error instanceof BodyTooLarge ? failure('tooLarge', 413) : failure('invalid', 400);
    }
    const parsed = bookingSchema(receivedAt).safeParse(body);
    if (!parsed.success) return failure('invalid', 400);

    const {requestId, draft, websiteLanguage, token} = parsed.data;
    const fingerprint = digest(JSON.stringify([websiteLanguage, bookingPayload(draft)]));
    const previous = requests.get(requestId);
    if (previous) {
      if (previous.fingerprint !== fingerprint) return failure('invalid', 409);
      return previous.result ? response(previous.result) : failure('pending', 409);
    }

    const entry: {fingerprint: string; expires: number; result?: Received} = {fingerprint, expires: now + 24 * hour};
    requests.set(requestId, entry);
    if (settings.verify) {
      let valid = false;
      try {
        valid = Boolean(token && await settings.verify(token));
      } catch {
        // A failed challenge service never permits mail.
      }
      if (!valid) {
        requests.delete(requestId);
        return failure('challenge', 403);
      }
    }

    const address = digest(draft.email.toLowerCase());
    const limit = addresses.get(address) ?? {hits: 0, expires: now + hour};
    if (limit.hits >= 3) {
      requests.delete(requestId);
      return failure('rateLimit', 429);
    }
    limit.hits += 1;
    addresses.set(address, limit);

    const booking: BookingDelivery = {
      id: randomUUID(),
      draft, websiteLanguage, receivedAt,
      reference: `CP-${bookingToday(receivedAt).replaceAll('-', '')}-${randomBytes(4).toString('hex').toUpperCase()}`,
      estimate: bookingEstimate(draft, receivedAt),
    };
    try {
      await settings.send('admin', booking);
    } catch {
      requests.delete(requestId);
      return failure('delivery', 502);
    }

    let acknowledgement: Received['acknowledgement'] = 'sent';
    try {
      await settings.send('customer', booking);
    } catch {
      acknowledgement = 'failed';
    }
    entry.result = {ok: true, reference: booking.reference, acknowledgement};
    return response(entry.result);
  };
}
