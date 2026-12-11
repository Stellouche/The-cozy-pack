import type {useTranslations} from 'next-intl';
import {bookingPricing, shortServiceDurations, type BookingEstimate, type BookingService} from '../lib/booking-pricing';

type Translate = ReturnType<typeof useTranslations<'booking'>>;

export function bookingRateLabel(t: Translate, service: BookingService) {
  if (service === 'walk' || service === 'visit') {
    const [short, long] = shortServiceDurations;
    return t('rates.short', {
      shortMinutes: short, shortPrice: bookingPricing[service][short],
      longMinutes: long, longPrice: bookingPricing[service][long],
    });
  }
  return t(`rates.${service}`, {amount: bookingPricing[service].price, hours: bookingPricing[service].includedHours});
}

export function bookingPriceRows(t: Translate, estimate: BookingEstimate): [string, string][] {
  const hours = Math.floor(estimate.durationMinutes / 60);
  const minutes = estimate.durationMinutes % 60;
  const duration = hours && minutes ? t('pricing.hoursMinutes', {hours, minutes})
    : hours ? t('pricing.hours', {hours}) : t('pricing.minutes', {minutes});
  const rows: [string, string][] = [
    [t('fields.duration'), duration],
    [t('pricing.base'), t('priceAmount', {amount: estimate.base})],
  ];
  if (estimate.extraHours) rows.push([
    t('pricing.extra'),
    t(estimate.capped ? 'pricing.extraCapped' : 'pricing.extraAmount', {
      hours: estimate.extraHours, rate: bookingPricing.overtime.hourlyPrice, amount: estimate.extra,
    }),
  ]);
  return rows;
}
