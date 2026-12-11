import 'server-only';

import nodemailer from 'nodemailer';
import {bookingEmail} from './booking-email';
import type {BookingDelivery} from './booking-handler';

type SmtpSettings = {host: string; port: number; user: string; password: string; recipient: string};

export function createBookingTransport(config: SmtpSettings) {
  const transport = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    requireTLS: true,
    auth: {user: config.user, pass: config.password},
    tls: {minVersion: 'TLSv1.2', rejectUnauthorized: true},
    connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000,
    disableFileAccess: true, disableUrlAccess: true,
  });

  return async function send(kind: 'admin' | 'customer', booking: BookingDelivery) {
    const to = kind === 'admin' ? config.recipient : booking.draft.email;
    const sent = await transport.sendMail({
      ...bookingEmail(kind, booking),
      messageId: `<${booking.id}.${kind}@${config.user.split('@').at(-1)}>`,
      from: {name: 'The Cozy Pack', address: config.user},
      to: {name: '', address: to},
      replyTo: {name: '', address: kind === 'admin' ? booking.draft.email : config.recipient},
    });
    if (!sent.accepted.includes(to)) throw new Error('SMTP recipient not accepted');
  };
}
