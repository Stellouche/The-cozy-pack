const minutesPerHour = 60;

export const bookingPricing = {
  overnight: {price: 100, includedHours: 24, extraCap: 65},
  daycare: {price: 65, includedHours: 8},
  walk: {'30': 35, '60': 50},
  visit: {'30': 45, '60': 65},
  overtime: {graceMinutes: 30, hourlyPrice: 10},
  cancellationHours: 48,
} as const;

export const shortServiceDurations = ['30', '60'] as const;
export type BookingService = 'overnight' | 'daycare' | 'walk' | 'visit';

export type BookingEstimate = {
  durationMinutes: number;
  base: number;
  extraHours: number;
  extra: number;
  capped: boolean;
  total: number;
};

export function needsOvernight(durationMinutes: number) {
  return durationMinutes >= bookingPricing.overnight.includedHours * minutesPerHour;
}

export function calculateBookingPrice(service: BookingService, durationMinutes: number): BookingEstimate | null {
  if (!Number.isSafeInteger(durationMinutes) || durationMinutes <= 0) return null;
  if (service === 'daycare' && needsOvernight(durationMinutes)) return null;

  if (service === 'walk' || service === 'visit') {
    const duration = shortServiceDurations.find((value) => Number(value) === durationMinutes);
    if (!duration) return null;
    const base = bookingPricing[service][duration];
    return {durationMinutes, base, extraHours: 0, extra: 0, capped: false, total: base};
  }

  const rate = bookingPricing[service];
  const periodMinutes = rate.includedHours * minutesPerHour;
  const periods = service === 'overnight' ? Math.max(1, Math.floor(durationMinutes / periodMinutes)) : 1;
  const base = periods * rate.price;
  const overtimeMinutes = Math.max(0, durationMinutes - periods * periodMinutes - bookingPricing.overtime.graceMinutes);
  const extraHours = Math.ceil(overtimeMinutes / minutesPerHour);
  const uncappedExtra = extraHours * bookingPricing.overtime.hourlyPrice;
  const extra = service === 'overnight' ? Math.min(uncappedExtra, bookingPricing.overnight.extraCap) : uncappedExtra;
  return {durationMinutes, base, extraHours, extra, capped: extra < uncappedExtra, total: base + extra};
}
