import {createTranslator, type Locale} from 'next-intl';
import en from '../../../messages/en.json';
import fr from '../../../messages/fr.json';
import ro from '../../../messages/ro.json';
import {bookingPriceRows} from '../../i18n/booking-prices';
import {bookingTimeZone, dateFields, dogFields, dogIdentityFields, isBookingService, options, ownerFields, type BookingDraft, type BookingField} from '../booking';
import {contactConfig} from '../contact';
import type {BookingDelivery} from './booking-handler';

const translations = {en, fr, ro};
type Translate = ReturnType<typeof createTranslator<typeof en, 'booking'>>;
type Section = {title: string; rows: [label: string, value: string, href?: string][]};

function whatsappUrl(phone: string) {
  const international = phone.trim().replace(/^00/, '+');
  if (!/^\+[\d ().-]+$/.test(international)) return undefined;
  const digits = international.replace(/\D/g, '');
  return /^[1-9]\d{6,14}$/.test(digits) ? `https://wa.me/${digits}` : undefined;
}

export function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (char) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[char] ?? char));
}

function template(locale: Locale, title: string, intro: string, sections: Section[], closing: string[]) {
  const esc = escapeHtml;
  const text = [title, intro, ...sections.map(({title, rows}) => title + '\n' + rows.map(([k, v, href]) => k + ': ' + (href ?? v)).join('\n')), ...closing].join('\n\n');
  const html = `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;background:#FFF9ED;color:#172A50;font:16px Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#FFF9ED"><tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;margin:auto">
<tr><td style="background:#172A50;color:#F5CF6D;padding:24px;font:bold 24px Georgia,serif">the cozy<br>pack.</td></tr>
<tr><td style="padding:24px;line-height:1.55">
<h1 style="font: bold 26px Georgia,serif;margin:0 0 16px">${esc(title)}</h1><p>${esc(intro)}</p>
${sections.map((section) => `<h2 style="font:bold 19px Georgia,serif;margin:22px 0 8px">${esc(section.title)}</h2>
<table width="100%" cellspacing="0" cellpadding="0" style="background:#F7ECD5;table-layout:fixed">
${section.rows.map(([key, value, href]) => `<tr><th scope="row" width="40%" align="left" valign="top" style="padding:8px;word-break:break-word">${esc(key)}</th><td style="padding:8px;word-break:break-word">${href ? `<a href="${esc(href)}" style="color:#172A50">${esc(value)}</a>` : esc(value).replace(/\r?\n/g, '<br>')}</td></tr>`).join('')}</table>`).join('')}
${closing.map((paragraph) => `<p>${esc(paragraph)}</p>`).join('')}
</td></tr></table></td></tr></table></body></html>`;
  return {text, html};
}

function rows(fields: readonly BookingField[], draft: BookingDraft, t: Translate, locale: Locale): Section['rows'] {
  return fields.flatMap((field): Section['rows'] => {
    const value = draft[field];
    if (!value || field === 'ageUnit') return [];
    if (field === 'age') {
      const unit = t(draft.ageUnit === 'months' ? 'choices.months' : 'choices.years');
      return [[t('fields.age'), t('ageValue', {value, unit})]];
    }
    const key = field === 'arrival' && draft.service !== 'overnight' ? 'serviceDate'
      : field === 'start' && (draft.service === 'walk' || draft.service === 'visit') ? 'preferredTime' : field;
    if (field === 'arrival' || field === 'departure') {
      const formatted = new Intl.DateTimeFormat(locale, {dateStyle: 'medium', timeZone: bookingTimeZone})
        .format(new Date(`${value}T12:00:00Z`));
      return [[t(`fields.${key}`), formatted]];
    }
    if (Object.hasOwn(options, field)) {
      const values = options[field as keyof typeof options];
      const choice = values.find((item) => item === value);
      if (choice) return [[t(`fields.${key}`), t(`choices.${choice}`)]];
    }
    return [[t(`fields.${key}`), value]];
  });
}

export function bookingEmail(kind: 'admin' | 'customer', booking: BookingDelivery) {
  const {draft, estimate, receivedAt, reference} = booking;
  const locale = kind === 'admin' ? 'en' : draft.communicationLanguage;
  const t = createTranslator({locale, messages: translations[locale], namespace: 'booking'});
  const selected = isBookingService(draft.service) ? t(`services.${draft.service}`) : '';
  const received = new Intl.DateTimeFormat(locale, {dateStyle: 'medium', timeStyle: 'short', timeZone: bookingTimeZone}).format(receivedAt);
  const title = kind === 'admin' ? 'New booking request' : t('mail.title');
  const sections: Section[] = [
    {title: t('steps.service'), rows: [[t('mail.reference'), reference], [t('mail.received'), received], [t('fields.service'), selected]]},
    {title: t('steps.dates'), rows: rows(dateFields(draft.service).filter((field) => field !== 'duration'), draft, t, locale)},
    {title: t('estimate'), rows: [
      ...(estimate ? bookingPriceRows(t, estimate) : []),
      [t('pricing.total'), estimate ? t('priceAmount', {amount: estimate.total}) : t('pricePending')],
      [t('pricing.travelLabel'), t('pricing.travelPending')],
    ]},
  ];
  if (kind === 'admin') {
    const owner = rows(ownerFields.filter((field) => field !== 'method' && field !== 'communicationLanguage'), draft, t, locale);
    owner.push([t('fields.websiteLanguage'), t(`choices.${booking.websiteLanguage}`)]);
    owner.push(...rows(['communicationLanguage', 'method'], draft, t, locale));
    const whatsapp = whatsappUrl(draft.phone);
    if (whatsapp) owner.push([t('choices.whatsapp'), t('mail.whatsapp'), whatsapp]);
    sections.push({title: t('steps.owner'), rows: owner});

    const active = new Set(dogFields(draft));
    const groups = [
      {title: t('steps.dog'), fields: dogIdentityFields},
      {title: t('groups.behaviour'), fields: ['social', 'people', 'bite', 'biteDetails']},
      {title: t('groups.health'), fields: ['vaccinations', 'allergies', 'allergyDetails', 'medication', 'medicationDetails', 'separation', 'concerns']},
      {title: t('groups.routines'), fields: ['routines', 'anything']},
    ] as const satisfies readonly {title: string; fields: readonly BookingField[]}[];
    for (const group of groups) {
      const entries = rows(group.fields.filter((field) => active.has(field)), draft, t, locale);
      sections.push({title: group.title, rows: entries.length ? entries : [[t('fields.anything'), t('mail.notProvided')]]});
    }
  } else {
    sections.push({title: t('steps.dog'), rows: rows(['dogName', 'age'], draft, t, locale)});
  }
  const closing = kind === 'customer' ? [t('estimateNote'), t('mail.next'), contactConfig.email ?? ''] : [];
  const intro = kind === 'admin' ? 'A new enquiry arrived through The Cozy Pack website.' : t('mail.greeting', {owner: draft.firstName, dog: draft.dogName});
  const subject = kind === 'admin' ? `${title} — ${draft.dogName} — ${selected}` : `${title} — ${reference}`;
  return {subject, ...template(locale, title, intro, sections, closing)};
}
