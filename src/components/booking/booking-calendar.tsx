'use client';

import {CalendarDays} from 'lucide-react';
import {useLocale, useTranslations} from 'next-intl';
import {useRef, useState} from 'react';
import {DayPicker, TZDate} from 'react-day-picker';
import {enGB, fr, ro} from 'react-day-picker/locale';
import 'react-day-picker/style.css';
import {bookingTimeZone, bookingToday, type BookingErrors, type BookingDraft} from '@/lib/booking';
import styles from './booking.module.css';

const locales = {en: enGB, fr, ro};

function toDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new TZDate(year, month - 1, day, 12, bookingTimeZone);
}

export function BookingCalendar({draft, errors, onChange}: {
  draft: BookingDraft;
  errors: BookingErrors;
  onChange: (arrival: string, departure: string) => void;
}) {
  const t = useTranslations('booking');
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const range = draft.service === 'overnight';
  const dateLabel = range ? t('calendar.range') : t('fields.serviceDate');
  const today = toDate(bookingToday());
  const arrival = draft.arrival ? toDate(draft.arrival) : undefined;
  const departure = draft.departure ? toDate(draft.departure) : undefined;
  const fullDate = new Intl.DateTimeFormat(locale, {dateStyle: 'long', timeZone: bookingTimeZone});
  const label = arrival ? (range
    ? t('calendar.rangeValue', {arrival: fullDate.format(arrival), departure: departure ? fullDate.format(departure) : t('calendar.chooseDeparture')})
    : fullDate.format(arrival)) : t('calendar.choose');
  const invalid = errors.arrival ?? errors.departure;

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  const common = {
    locale: locales[locale],
    timeZone: bookingTimeZone,
    today,
    startMonth: today,
    defaultMonth: arrival && arrival >= today ? arrival : today,
    disabled: {before: today},
    autoFocus: true,
    labels: {
      ...(locale === 'ro' ? {labelNav: () => t('steps.dates')} : {}),
      labelNext: () => t('calendar.next'),
      labelPrevious: () => t('calendar.previous'),
      labelDayButton: (date: Date) => new Intl.DateTimeFormat(locale, {dateStyle: 'full', timeZone: bookingTimeZone}).format(date),
    },
  };
  return (
    <div className={styles.field} onKeyDown={(event) => {
      if (event.key === 'Escape' && open) { event.preventDefault(); close(); }
    }}>
      <label id="booking-date-label" htmlFor="arrival">{dateLabel}</label>
      <button
        ref={trigger}
        type="button"
        id="arrival"
        className={styles.dateTrigger}
        aria-labelledby="booking-date-label booking-date-value"
        aria-expanded={open}
        aria-controls="booking-calendar"
        data-invalid={Boolean(invalid)}
        aria-describedby={invalid ? 'booking-date-error' : undefined}
        onClick={() => setOpen(!open)}
      >
        <CalendarDays size={18} aria-hidden="true" />
        <span id="booking-date-value">{label}</span>
      </button>
      <div id="booking-calendar" hidden={!open} className={styles.calendar}>
        {open && (range ? (
          <DayPicker {...common} mode="range" min={1} excludeDisabled resetOnSelect
            selected={arrival ? {from: arrival, to: departure} : undefined}
            onSelect={(value) => {
              onChange(value?.from ? bookingToday(value.from) : '', value?.to ? bookingToday(value.to) : '');
              if (value?.from && value.to) close();
            }} />
        ) : (
          <DayPicker {...common} mode="single" selected={arrival} required
            onSelect={(value) => { onChange(bookingToday(value), ''); close(); }} />
        ))}
      </div>
      {invalid && <p id="booking-date-error" className={styles.error}>{t(`errors.${invalid}`)}</p>}
      <p className={styles.hint}>{t('calendar.availability')}</p>
    </div>
  );
}
