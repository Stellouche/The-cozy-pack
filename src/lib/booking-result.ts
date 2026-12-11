export type BookingMode = {kind: 'demo' | 'local'} | {kind: 'public'; siteKey: string};

export type BookingResult =
  | {ok: true; reference: string; acknowledgement: 'sent' | 'failed'}
  | {ok: false; code: 'invalid' | 'origin' | 'tooLarge' | 'rateLimit' | 'challenge' | 'pending' | 'unavailable' | 'delivery'};
