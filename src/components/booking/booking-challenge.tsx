'use client';

import Script from 'next/script';
import {useEffect, useRef, useState} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import styles from './booking.module.css';

type Turnstile = {
  render: (node: HTMLElement, options: {
    sitekey: string;
    action: string;
    language: string;
    callback: (token: string) => void;
    'error-callback': () => void;
    'expired-callback': () => void;
    size: 'flexible';
  }) => string;
  remove: (widget: string) => void;
};

export function BookingChallenge({siteKey, onToken}: {siteKey: string; onToken: (token: string | null) => void}) {
  const locale = useLocale();
  const t = useTranslations('booking');
  const container = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const turnstile = (window as Window & {turnstile?: Turnstile}).turnstile;
    if (!ready || !turnstile || !container.current) return;
    const widget = turnstile.render(container.current, {
      sitekey: siteKey, action: 'booking', language: locale, size: 'flexible',
      callback: (token) => { setFailed(false); onToken(token); },
      'error-callback': () => { setFailed(true); onToken(null); },
      'expired-callback': () => onToken(null),
    });
    return () => { turnstile.remove(widget); onToken(null); };
  }, [ready, locale, siteKey, onToken]);

  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={() => setReady(true)} onError={() => setFailed(true)} />
      <div ref={container} className={styles.challenge} />
      {failed && <p role="alert" className={styles.error}>{t('submission.challenge')}</p>}
    </>
  );
}
