import {calculateBookingPrice, needsOvernight, shortServiceDurations, type BookingService} from './booking-pricing';

export type {BookingService} from './booking-pricing';

export const bookingServices = {
  overnight: {symbol: '☾'},
  daycare: {symbol: '☀'},
  walk: {symbol: '♧'},
  visit: {symbol: '⌂'},
} as const satisfies Record<BookingService, {symbol: string}>;

export function isBookingService(value: unknown): value is BookingService {
  return typeof value === 'string' && Object.hasOwn(bookingServices, value);
}

export const bookingSteps = ['service', 'dates', 'owner', 'dog', 'review'] as const;
export type BookingStep = (typeof bookingSteps)[number];

export const options = {
  duration: shortServiceDurations,
  method: ['whatsapp', 'email'],
  communicationLanguage: ['en', 'ro', 'fr'],
  ageUnit: ['months', 'years'],
  sex: ['male', 'female'],
  sterilised: ['yes', 'no', 'unsure'],
  social: ['playful', 'calm', 'shy', 'reactive', 'space', 'unsure'],
  people: ['yes', 'warm', 'no', 'unsure'],
  bite: ['yes', 'no'],
  vaccinations: ['yes', 'no', 'unsure'],
  allergies: ['yes', 'no', 'unsure'],
  medication: ['yes', 'no', 'unsure'],
  separation: ['yes', 'no', 'unsure'],
} as const;

export type BookingLanguage = (typeof options.communicationLanguage)[number];

export function isBookingLanguage(value: unknown): value is BookingLanguage {
  return options.communicationLanguage.some((language) => language === value);
}

export function createBookingDraft(language: BookingLanguage | '' = '') {
  return {
    service: '', arrival: '', departure: '', start: '', end: '', duration: '', area: '',
    firstName: '', lastName: '', email: '', phone: '', method: '', communicationLanguage: language,
    dogName: '', breed: '', age: '', ageUnit: 'years', weight: '', sex: '', sterilised: '',
    social: '', people: '', bite: '', biteDetails: '', vaccinations: '', allergies: '',
    allergyDetails: '', medication: '', medicationDetails: '', separation: '',
    concerns: '', routines: '', anything: '',
  };
}

export type BookingDraft = ReturnType<typeof createBookingDraft>;
export type BookingField = keyof BookingDraft;
export type BookingError = 'required' | 'past' | 'period' | 'overnightRequired' | 'email' | 'phone' | 'age' | 'weight' | 'time';
export type BookingErrors = Partial<Record<BookingField, BookingError>>;

export const bookingTimeZone = 'Europe/Bucharest';
const dateTimeFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: bookingTimeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

function bucharestDateTime(date: Date) {
  return dateTimeFormat.format(date).replace(', ', ' ').replace(' ', 'T');
}

export function bookingToday(now = new Date()) {
  return bucharestDateTime(now).slice(0, 10);
}

function localTime(date: string, time: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return NaN;
  const wallTime = `${date}T${time}`;
  const utc = Date.parse(`${wallTime}Z`);
  if (!Number.isFinite(utc)) return NaN;

  // Check the offsets on either side of a possible daylight-saving transition.
  for (const reference of [utc - 86400000, utc + 86400000]) {
    const offset = Date.parse(`${bucharestDateTime(new Date(reference))}Z`) - reference;
    const candidate = utc - offset;
    if (bucharestDateTime(new Date(candidate)) === wallTime) return candidate;
  }
  return NaN;
}

export function isStay(service: string) {
  return service === 'overnight' || service === 'daycare';
}

export function dateFields(service: string): BookingField[] {
  if (service === 'overnight') return ['arrival', 'start', 'departure', 'end'];
  if (service === 'daycare') return ['arrival', 'start', 'end'];
  return ['arrival', 'start', 'duration', 'area'];
}

export const ownerFields = ['firstName', 'lastName', 'email', 'phone', 'method', 'communicationLanguage'] as const;
export const dogIdentityFields = ['dogName', 'breed', 'age', 'ageUnit', 'weight', 'sex', 'sterilised'] as const satisfies readonly BookingField[];

export function dogFields(draft: BookingDraft): BookingField[] {
  return [
    ...dogIdentityFields, 'social', 'people', 'bite',
    ...(draft.bite === 'yes' ? ['biteDetails' as const] : []),
    ...(isStay(draft.service) ? ['vaccinations' as const] : []),
    'allergies', ...(draft.allergies === 'yes' ? ['allergyDetails' as const] : []),
    'medication', ...(draft.medication === 'yes' ? ['medicationDetails' as const] : []),
    ...(isStay(draft.service) ? ['separation' as const, 'routines' as const] : []),
    'concerns', 'anything',
  ];
}

const optionalDogFields: ReadonlySet<BookingField> = new Set([
  'biteDetails', 'allergyDetails', 'medicationDetails', 'routines', 'concerns', 'anything',
]);

export function validateBooking(step: BookingStep, draft: BookingDraft, now = new Date()): BookingErrors {
  const errors: BookingErrors = {};
  const requireFields = (fields: readonly BookingField[]) => {
    for (const field of fields) if (!draft[field].trim()) errors[field] = 'required';
  };
  if (step === 'service' && !isBookingService(draft.service)) errors.service = 'required';
  if (step === 'dates') {
    requireFields(dateFields(draft.service));
    const start = localTime(draft.arrival, draft.start);
    if (draft.arrival && draft.arrival < bookingToday(now)) errors.arrival = 'past';
    else if (draft.arrival && draft.start && !Number.isFinite(start)) errors.start = 'time';
    else if (start < now.getTime()) errors.start = 'past';
    if (isStay(draft.service)) {
      const endDate = draft.service === 'overnight' ? draft.departure : draft.arrival;
      const end = localTime(endDate, draft.end);
      if (draft.service === 'overnight' && endDate && endDate <= draft.arrival) errors.departure = 'period';
      else if (endDate && draft.end && !Number.isFinite(end)) errors.end = 'time';
      else if (end <= start) errors.end = 'period';
      else if (draft.service === 'daycare' && needsOvernight((end - start) / 60000)) errors.end = 'overnightRequired';
    } else if (draft.duration && !options.duration.some((value) => value === draft.duration)) {
      errors.duration = 'required';
    }
  }
  if (step === 'owner') {
    requireFields(ownerFields);
    if (!options.method.some((method) => method === draft.method)) errors.method = 'required';
    if (!isBookingLanguage(draft.communicationLanguage)) errors.communicationLanguage = 'required';
    if (draft.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) errors.email = 'email';
    const phone = draft.phone.trim().replace(/^00/, '+');
    if (phone && (!/^\+?[\d ().-]+$/.test(phone) || !/^\d{7,15}$/.test(phone.replace(/\D/g, '')))) errors.phone = 'phone';
  }
  if (step === 'dog') {
    requireFields(dogFields(draft).filter((field) => !optionalDogFields.has(field)));
    if (draft.age && (!Number.isFinite(Number(draft.age)) || Number(draft.age) < 0)) errors.age = 'age';
    if (draft.weight && (!Number.isFinite(Number(draft.weight)) || Number(draft.weight) <= 0)) errors.weight = 'weight';
  }
  return errors;
}

export function bookingEstimate(draft: BookingDraft, now = new Date()) {
  if (!isBookingService(draft.service)) return null;
  if (Object.keys(validateBooking('dates', draft, now)).some((field) => field !== 'area')) return null;
  const endDate = draft.service === 'overnight' ? draft.departure : draft.arrival;
  const durationMinutes = isStay(draft.service)
    ? (localTime(endDate, draft.end) - localTime(draft.arrival, draft.start)) / 60000
    : Number(draft.duration);
  return calculateBookingPrice(draft.service, durationMinutes);
}

export function activeBookingFields(draft: BookingDraft): BookingField[] {
  return ['service', ...dateFields(draft.service), ...ownerFields, ...dogFields(draft)];
}

export function bookingPayload(draft: BookingDraft) {
  return Object.fromEntries(activeBookingFields(draft).map((field) => [field, draft[field].trim()]));
}
