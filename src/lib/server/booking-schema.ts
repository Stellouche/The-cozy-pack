import {z} from 'zod';
import {activeBookingFields, createBookingDraft, options, validateBooking} from '../booking';
import {routing} from '../../i18n/routing';

const short = (limit: number) => z.string().max(limit).regex(/^[^\x00-\x1f\x7f]*$/u).trim();
const notes = z.string().max(2000).regex(/^[^\x00-\x08\x0b\x0c\x0e-\x1f\x7f]*$/u).trim();
const date = z.iso.date();
const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
const number = z.string().max(12).regex(/^\d+(?:\.\d+)?$/);

export function bookingSchema(now: Date) {
  return z.strictObject({
    requestId: z.uuidv4(),
    locale: z.enum(routing.locales),
    token: z.string().min(1).max(2048).optional(),
    booking: z.strictObject({
      service: z.enum(['overnight', 'daycare', 'walk', 'visit']),
      arrival: date, departure: date.optional(), start: time, end: time.optional(),
      duration: z.enum(options.duration).optional(), area: short(200).optional(),
      firstName: short(200), lastName: short(200),
      email: short(254).pipe(z.email()), phone: short(40), method: z.enum(options.method),
      communicationLanguage: z.enum(options.communicationLanguage),
      dogName: short(200), breed: short(200), age: number, ageUnit: z.enum(options.ageUnit),
      weight: number, sex: z.enum(options.sex), sterilised: z.enum(options.sterilised),
      social: z.enum(options.social), people: z.enum(options.people), bite: z.enum(options.bite),
      biteDetails: notes.optional(), vaccinations: z.enum(options.vaccinations).optional(),
      allergies: z.enum(options.allergies), allergyDetails: notes.optional(),
      medication: z.enum(options.medication), medicationDetails: notes.optional(),
      separation: z.enum(options.separation).optional(), concerns: notes.optional(),
      routines: notes.optional(), anything: notes.optional(),
    }),
  }).transform((input, ctx) => {
    const draft = {...createBookingDraft(), ...input.booking};
    const active = new Set<string>(activeBookingFields(draft));
    if (Object.keys(input.booking).some((key) => !active.has(key)) ||
      (['dates', 'owner', 'dog'] as const).some((step) => Object.keys(validateBooking(step, draft, now)).length)) {
      ctx.addIssue({code: 'custom', message: 'Invalid booking'});
      return z.NEVER;
    }
    return {requestId: input.requestId, websiteLanguage: input.locale, token: input.token, draft};
  });
}
