'use client';

import {CircleCheck} from 'lucide-react';
import {useEffect, useRef, useState, type InputHTMLAttributes} from 'react';
import {Link} from '@/i18n/navigation';
import {bookingPriceRows, bookingRateLabel} from '@/i18n/booking-prices';
import {useFormatter, useLocale, useTranslations} from 'next-intl';
import {
  bookingEstimate, bookingPayload, bookingServices, bookingSteps, createBookingDraft, dateFields, dogFields, dogIdentityFields,
  isBookingLanguage, isBookingService, isStay, options, ownerFields, validateBooking,
  type BookingDraft, type BookingErrors, type BookingField, type BookingLanguage, type BookingService, type BookingStep,
} from '@/lib/booking';
import type {BookingMode, BookingResult} from '@/lib/booking-result';
import {bookingPricing, type BookingEstimate} from '@/lib/booking-pricing';
import {legalPaths} from '@/lib/legal-paths';
import {BookingCalendar} from './booking-calendar';
import {BookingChallenge} from './booking-challenge';
import styles from './booking.module.css';

type Translate = ReturnType<typeof useTranslations<'booking'>>;
export type ServiceInfo = Record<BookingService, {label: string; description: string}>;

function fieldLabel(t: Translate, draft: BookingDraft, field: BookingField) {
  if (field === 'arrival' && draft.service !== 'overnight') return t('fields.serviceDate');
  if (field === 'start' && !isStay(draft.service)) return t('fields.preferredTime');
  if (field === 'sterilised' && draft.sex === 'female') return t('fields.spayed');
  if (field === 'sterilised' && draft.sex === 'male') return t('fields.neutered');
  return t(`fields.${field}`);
}

function isChoice(field: BookingField): field is keyof typeof options {
  return Object.hasOwn(options, field);
}

const notes = new Set<BookingField>(['biteDetails', 'allergyDetails', 'medicationDetails', 'concerns', 'routines', 'anything']);
const inputProps: Partial<Record<BookingField, InputHTMLAttributes<HTMLInputElement>>> = {
  start: {type: 'time'}, end: {type: 'time'},
  firstName: {autoComplete: 'given-name'}, lastName: {autoComplete: 'family-name'},
  email: {type: 'email', autoComplete: 'email'}, phone: {type: 'tel', autoComplete: 'tel'},
  area: {autoComplete: 'street-address'},
  age: {type: 'number', inputMode: 'decimal', min: 0, step: 'any'},
  weight: {type: 'number', inputMode: 'decimal', min: 0, step: 'any'},
};

function BookingFieldInput({field, draft, onChange, error}: {
  field: BookingField;
  draft: BookingDraft;
  onChange: (value: string) => void;
  error?: string;
}) {
  const t = useTranslations('booking');
  const label = fieldLabel(t, draft, field);
  const optional = notes.has(field);
  const help = field === 'anything' ? t('dogHelp') : field === 'phone' ? t('phoneHelp')
    : field === 'communicationLanguage' ? t('communicationLanguageHelp') : undefined;
  const describedBy = [help && field + '-help', error && field + '-error'].filter(Boolean).join(' ') || undefined;
  const shared = {'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy};
  const textProps = {id: field, value: draft[field], ...shared, 'aria-required': !optional};

  return (
    <div className={styles.field}>
      {isChoice(field) && field !== 'ageUnit' ? (
        <fieldset id={field} {...shared}>
          <legend>{label}</legend>
          <div className={styles.choices}>
            {options[field].map((choice) => (
              <label key={choice}>
                <input type="radio" name={field} value={choice} checked={draft[field] === choice} onChange={() => onChange(choice)} {...shared} required />
                {t(`choices.${choice}`)}
              </label>
            ))}
          </div>
        </fieldset>
      ) : (
        <>
          <label htmlFor={field}>{label} {optional && <small>{t('optional')}</small>}</label>
          {field === 'ageUnit' ? (
            <select {...textProps} onChange={(event) => onChange(event.target.value)}>
              {options.ageUnit.map((choice) => <option key={choice} value={choice}>{t(`choices.${choice}`)}</option>)}
            </select>
          ) : notes.has(field) ? (
            <textarea {...textProps} rows={3} maxLength={2000} placeholder={field === 'anything' ? t('dogPlaceholder') : undefined} onChange={(event) => onChange(event.target.value)} />
          ) : (
            <input {...inputProps[field]} {...textProps} maxLength={field === 'email' ? 254 : field === 'phone' ? 40 : 200} onChange={(event) => onChange(event.target.value)} />
          )}
        </>
      )}
      {help && <p id={field + '-help'} className={styles.hint}>{help}</p>}
      {error && <p id={field + '-error'} className={styles.error}>{error}</p>}
    </div>
  );
}

function ReviewGroup({title, fields, draft, edit, busy, websiteLanguage}: {
  title: string; fields: readonly BookingField[]; draft: BookingDraft; edit: () => void; busy: boolean;
  websiteLanguage?: BookingLanguage;
}) {
  const t = useTranslations('booking');
  const format = useFormatter();
  const shown = fields.filter((field) => draft[field].trim() && field !== 'ageUnit');
  return (
    <section className={styles.reviewGroup}>
      <div className={styles.reviewHeading}>
        <h3>{title}</h3>
        <button type="button" onClick={edit} disabled={busy} aria-label={t('editSection', {section: title})}>{t('edit')}</button>
      </div>
      <dl>
        {shown.map((field) => {
          const value = draft[field];
          let text = value;
          if (field === 'age') text = t('ageValue', {value, unit: t(draft.ageUnit === 'months' ? 'choices.months' : 'choices.years')});
          else if (isChoice(field)) {
            const choice = options[field].find((item) => item === value);
            if (choice) text = t(`choices.${choice}`);
          } else if (field === 'arrival' || field === 'departure') {
            text = format.dateTime(new Date(`${value}T12:00:00Z`), {dateStyle: 'medium', timeZone: 'Europe/Bucharest'});
          }
          return <div key={field}><dt>{fieldLabel(t, draft, field)}</dt><dd>{text}</dd></div>;
        })}
        {websiteLanguage && <div><dt>{t('fields.websiteLanguage')}</dt><dd>{t(`choices.${websiteLanguage}`)}</dd></div>}
      </dl>
    </section>
  );
}

function PriceEstimate({estimate}: {estimate: BookingEstimate | null}) {
  const t = useTranslations('booking');

  return (
    <>
      {estimate && <dl className={styles.priceBreakdown}>
        {bookingPriceRows(t, estimate).map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>}
      <p>{t('estimate')}</p>
      <strong aria-live="polite">{estimate ? t('priceAmount', {amount: estimate.total}) : t('pricePending')}</strong>
      <p className={styles.hint}>{t('estimateNote')} {t('pricing.travelNote')}</p>
    </>
  );
}

export function BookingForm({initialService, services, mode}: {initialService?: BookingService; services: ServiceInfo; mode: BookingMode}) {
  const t = useTranslations('booking');
  const locale = useLocale();
  const [draft, setDraft] = useState<BookingDraft>(() => ({...createBookingDraft(locale), service: initialService ?? ''}));
  const [step, setStep] = useState<BookingStep>('service');
  const [errors, setErrors] = useState<BookingErrors>({});
  const [editing, setEditing] = useState(false);
  const [complete, setComplete] = useState<'demo' | Extract<BookingResult, {ok: true}> | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<Extract<BookingResult, {ok: false}>['code'] | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [challengeVersion, resetChallenge] = useState(0);
  const sending = useRef(false);
  const request = useRef<{key: string; id: string}>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const invalidField = useRef<string>(null);

  useEffect(() => {
    heading.current?.focus();
  }, [step, complete]);

  useEffect(() => {
    const first = invalidField.current;
    if (!first) return;
    invalidField.current = null;
    const field = document.getElementById(first === 'departure' ? 'arrival' : first);
    if (field instanceof HTMLFieldSetElement) field.querySelector('input')?.focus();
    else field?.focus();
  }, [errors]);

  const selected = isBookingService(draft.service) ? draft.service : null;
  const estimate = bookingEstimate(draft);

  function update(field: BookingField, value: string) {
    if (field === 'communicationLanguage' && !isBookingLanguage(value)) return;
    setDraft((current) => ({...current, [field]: value}));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = {...current};
      delete next[field];
      return next;
    });
  }

  function goTo(next: BookingStep) {
    setErrors({});
    setSubmissionError(null);
    setStep(next);
  }

  async function submit() {
    if (sending.current) return;
    if (mode.kind === 'demo') {
      setDraft(createBookingDraft());
      setComplete('demo');
      return;
    }
    if (mode.kind === 'public' && !token) {
      setSubmissionError('challenge');
      return;
    }
    sending.current = true;
    setSubmitting(true);
    setSubmissionError(null);
    const booking = bookingPayload(draft);
    const key = JSON.stringify([locale, booking]);
    if (request.current?.key !== key) request.current = {key, id: crypto.randomUUID()};
    try {
      const response = await fetch('/api/booking', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({requestId: request.current.id, locale, booking, ...(token ? {token} : {})}),
      });
      const result: BookingResult = await response.json();
      if (result.ok) {
        setComplete(result);
        setDraft(createBookingDraft());
        request.current = null;
        return;
      }
      setSubmissionError(result.code);
    } catch {
      setSubmissionError('delivery');
    } finally {
      sending.current = false;
      setSubmitting(false);
      setToken(null);
      resetChallenge((version) => version + 1);
    }
  }

  function advance() {
    const stepsToCheck = step === 'review' ? bookingSteps.slice(0, -1) : [step];
    for (const candidate of stepsToCheck) {
      const issues = validateBooking(candidate, draft);
      const firstInvalid = Object.keys(issues)[0];
      if (firstInvalid) {
        invalidField.current = firstInvalid;
        setStep(candidate);
        setErrors(issues);
        return;
      }
    }
    if (step === 'review') {
      void submit();
      return;
    }
    if (editing) {
      const next = bookingSteps.slice(0, -1).find((candidate) => Object.keys(validateBooking(candidate, draft)).length) ?? 'review';
      if (next === 'review') setEditing(false);
      goTo(next);
      return;
    }
    goTo(bookingSteps[bookingSteps.indexOf(step) + 1]);
  }

  function edit(next: BookingStep) {
    setEditing(true);
    goTo(next);
  }

  const field = (name: BookingField) => (
    <BookingFieldInput key={name} field={name} draft={draft} onChange={(value) => update(name, value)} error={errors[name] && t(`errors.${errors[name]}`)} />
  );

  if (complete) return (
    <div className={styles.complete}>
      {complete === 'demo' && <p className={styles.eyebrow}>{t('demoBadge')}</p>}
      {complete !== 'demo' && <CircleCheck size={26} className={styles.completeIcon} aria-hidden="true" />}
      <h2 tabIndex={-1} ref={heading}>{t(complete === 'demo' ? 'completeTitle' : 'submission.received')}</h2>
      {complete === 'demo' ? <p>{t('completeText')}</p> : (
        <>
          <p>{t('submission.reference', {reference: complete.reference})}</p>
          <p>{t(complete.acknowledgement === 'sent' ? 'submission.sent' : 'submission.partial')}</p>
        </>
      )}
      <Link className="button" href="/">{t('returnHome')}</Link>
    </div>
  );

  return (
    <>
      {mode.kind === 'demo' && <p className={styles.hint}>{t('demoText')}</p>}
      <ol className={styles.progress} role="list" aria-label={t('progress')}>
        {bookingSteps.map((item, index) => (
          <li key={item} aria-current={item === step ? 'step' : undefined} data-reached={index <= bookingSteps.indexOf(step)}>
            {t(`steps.${item}`)}
          </li>
        ))}
      </ol>
      <div className={styles.layout}>
        <div className={styles.panel} role="form" aria-labelledby="booking-step" aria-busy={submitting}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing && event.target instanceof HTMLInputElement && event.target.type !== 'radio') {
              event.preventDefault();
              advance();
            }
          }}>
          <h2 ref={heading} id="booking-step" tabIndex={-1}>{t(`titles.${step}`)}</h2>

          {step === 'service' && (
            <fieldset id="service" className={styles.serviceList} aria-invalid={Boolean(errors.service)} aria-describedby={errors.service ? 'service-error' : undefined}>
              <legend className={styles.srOnly}>{t('fields.service')}</legend>
              {(Object.keys(bookingServices) as BookingService[]).map((service) => (
                <label key={service} className={styles.serviceOption}>
                  <span className={styles.symbol} aria-hidden="true">{bookingServices[service].symbol}</span>
                  <span><strong>{services[service].label}</strong><span>{services[service].description}</span><small>{bookingRateLabel(t, service)}</small></span>
                  <input type="radio" name="service" value={service} checked={draft.service === service} onChange={() => update('service', service)} aria-describedby={errors.service ? 'service-error' : undefined} required />
                </label>
              ))}
              {errors.service && <p id="service-error" className={styles.error}>{t('errors.required')}</p>}
            </fieldset>
          )}

          {step === 'dates' && (
            <div className={styles.fields}>
              <p className={styles.hint}>{t('timeZone')}</p>
              <BookingCalendar draft={draft} errors={errors} onChange={(arrival, departure) => {
                update('arrival', arrival);
                update('departure', departure);
              }} />
              {isStay(draft.service) ? <div className={styles.pair}>{field('start')}{field('end')}</div>
                : <>{field('start')}{field('duration')}{field('area')}</>}
              {draft.service === 'daycare' && <p className={styles.hint}>{t('pricing.daycareLimit', {hours: bookingPricing.overnight.includedHours})}</p>}
              <div className={styles.mobileEstimate}><PriceEstimate estimate={estimate} /></div>
            </div>
          )}

          {step === 'owner' && <div className={styles.fields}>
            <div className={styles.pair}>{field('firstName')}{field('lastName')}</div>
            {field('email')}{field('phone')}
            {field('method')}
            {field('communicationLanguage')}
          </div>}

          {step === 'dog' && <div className={styles.fields}>
            <p>{t('dogIntro')}</p>
            <section className={styles.group}>
              <h3>{t('groups.general')}</h3>
              <div className={styles.pair}>{field('dogName')}{field('breed')}</div>
              <div className={styles.ageRow}>{field('age')}{field('ageUnit')}{field('weight')}</div>
              <div className={styles.pair}>{field('sex')}{field('sterilised')}</div>
            </section>
            <section className={styles.group}>
              <h3>{t('groups.behaviour')}</h3>
              {field('social')}{field('people')}{field('bite')}
              {draft.bite === 'yes' && field('biteDetails')}
            </section>
            <section className={styles.group}>
              <h3>{t('groups.health')}</h3>
              {isStay(draft.service) && field('vaccinations')}
              {field('allergies')}{draft.allergies === 'yes' && field('allergyDetails')}
              {field('medication')}{draft.medication === 'yes' && field('medicationDetails')}
              {isStay(draft.service) && field('separation')}
              {field('concerns')}
            </section>
            <section className={styles.group}>
              <h3>{t('groups.routines')}</h3>
              {isStay(draft.service) && field('routines')}
              {field('anything')}
            </section>
          </div>}

          {step === 'review' && (
            <div className={styles.fields}>
              <section className={styles.reviewGroup}>
                <div className={styles.reviewHeading}>
                  <h3>{t('steps.service')}</h3>
                  <button type="button" onClick={() => edit('service')} disabled={submitting} aria-label={t('editSection', {section: t('steps.service')})}>{t('edit')}</button>
                </div>
                {selected && <p>{services[selected].label}</p>}
              </section>
              <ReviewGroup title={t('steps.dates')} fields={dateFields(draft.service)} draft={draft} edit={() => edit('dates')} busy={submitting} />
              <ReviewGroup title={t('steps.owner')} fields={ownerFields} draft={draft} websiteLanguage={locale} edit={() => edit('owner')} busy={submitting} />
              <ReviewGroup title={t('groups.general')} fields={dogIdentityFields} draft={draft} edit={() => edit('dog')} busy={submitting} />
              <ReviewGroup title={t('groups.needs')} fields={dogFields(draft).filter((name) => !dogIdentityFields.some((field) => field === name))} draft={draft} edit={() => edit('dog')} busy={submitting} />
              <div className={styles.mobileEstimate}><PriceEstimate estimate={estimate} /></div>
              <p>{t('reviewNotice')}</p>
              <p className={styles.hint}>
                {t.rich('reviewLegal', {
                  privacy: (text) => <Link href={legalPaths.privacy} target="_blank" rel="noopener">{text}</Link>,
                  terms: (text) => <Link href={legalPaths.terms} target="_blank" rel="noopener">{text}</Link>,
                })}
              </p>
              {mode.kind === 'public' && <BookingChallenge key={challengeVersion} siteKey={mode.siteKey} onToken={setToken} />}
            </div>
          )}

          {Object.keys(errors).length > 0 && <p className={styles.error} role="alert">{t('fixErrors')}</p>}
          {submissionError && <p className={styles.error} role="alert">{t(`submission.${submissionError}`)}</p>}
          <div className={styles.navigation}>
            {step !== 'service' && <button className="button button-outline" type="button" disabled={submitting} onClick={() => goTo(bookingSteps[bookingSteps.indexOf(step) - 1])}>{t('back')}</button>}
            <button type="button" className="button" disabled={submitting || (step === 'review' && mode.kind === 'public' && !token)}
              onClick={advance}>{t(submitting ? 'submission.sending' : step === 'review' ? 'send' : editing ? 'returnReview' : 'continue')}</button>
          </div>
        </div>

        <aside className={styles.sidebar} aria-label={t('summary')}>
          <h2>{t('summary')}</h2>
          {selected ? <><p><strong>{services[selected].label}</strong></p><p>{services[selected].description}</p></> : <p>{t('chooseForSummary')}</p>}
          <div className={styles.asideEstimate}>
            <PriceEstimate estimate={estimate} />
          </div>
        </aside>
      </div>
    </>
  );
}
