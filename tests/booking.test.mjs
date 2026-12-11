import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {test} from 'node:test';
import ts from 'typescript';

// Load only the pure TypeScript modules. The tests never import the live SMTP transport.
const load = createRequire(import.meta.url);
load.extensions['.ts'] = (module, filename) => {
  const {outputText} = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true},
  });
  module._compile(outputText, filename);
};

const {bookingEstimate, bookingPayload, createBookingDraft, validateBooking} = load('../src/lib/booking.ts');
const {calculateBookingPrice} = load('../src/lib/booking-pricing.ts');
const {createBookingHandler} = load('../src/lib/server/booking-handler.ts');
const {bookingEmail} = load('../src/lib/server/booking-email.ts');

const now = new Date('2027-01-10T10:00:00Z');
const origin = 'http://127.0.0.1:3000';
const host = '127.0.0.1:3000';

function draft(service = 'overnight') {
  return {...createBookingDraft('en'), service, firstName: 'Alex', lastName: 'Test',
    email: 'alex@example.com', phone: '+40 700 000 000', method: 'email',
    arrival: '2027-02-02', departure: '2027-02-04', start: '12:00', end: service === 'daycare' ? '17:00' : '12:00',
    duration: '60', area: 'Sânpetru', dogName: 'Luna', breed: 'Mixed', age: '3', weight: '12',
    sex: 'female', sterilised: 'unsure', social: 'playful', people: 'warm', bite: 'no',
    vaccinations: 'unsure', allergies: 'no', medication: 'no', separation: 'no'};
}

function payload(booking = draft(), locale = 'en') {
  return {requestId: randomUUID(), locale, booking: bookingPayload(booking)};
}

function request(body, headers = {}) {
  return new Request(origin + '/api/booking', {
    method: 'POST',
    headers: {'Content-Type': 'application/json', origin, host, 'sec-fetch-site': 'same-origin', ...headers},
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

function handler(send = async () => {}, verify) {
  return createBookingHandler({origin, host, send, verify}, () => now);
}

test('recalculates the four services from the same rules as the form', async () => {
  for (const [service, duration, amount] of [['overnight', '60', 200], ['daycare', '60', 65], ['walk', '30', 35], ['walk', '60', 50], ['visit', '30', 45], ['visit', '60', 65]]) {
    const calls = [];
    const post = handler(async (_kind, received) => calls.push(received.estimate));
    const booking = {...draft(service), duration};
    assert.equal((await post(request(payload(booking)))).status, 200);
    const expected = bookingEstimate(booking, now);
    assert.equal(expected.total, amount);
    assert.deepEqual(calls, [expected, expected]);
  }
});

test('uses the overnight minimum, full periods, exact grace period and residual cap', () => {
  const cases = [[12*60,100], [24*60,100], [24*60+30,100], [24*60+31,110], [25*60+30,110],
    [26*60+30,120], [32*60,165], [48*60,200], [49*60,210], [49*60+30,210], [56*60,265]];
  for (const [minutes, total] of cases) assert.equal(calculateBookingPrice('overnight', minutes).total, total, String(minutes));
  assert.deepEqual(calculateBookingPrice('overnight', 32*60), {
    durationMinutes: 1920, base: 100, extraHours: 8, extra: 65, capped: true, total: 165,
  });
  assert.equal(bookingEstimate({...draft(), arrival:'2027-02-02', departure:'2027-02-03', start:'23:55', end:'00:05'}, now).total, 100);
});

test('applies daycare grace and sends 24-hour stays to overnight', () => {
  for (const [minutes, total] of [[360,65], [480,65], [510,65], [511,75], [540,75]]) {
    assert.equal(calculateBookingPrice('daycare', minutes).total, total);
  }
  assert.equal(calculateBookingPrice('daycare', 1440), null);
});

test('measures elapsed time across both Bucharest clock changes', async () => {
  const spring = {...draft(), arrival:'2027-03-27', departure:'2027-03-28'};
  const autumn = {...draft(), arrival:'2027-10-30', departure:'2027-10-31'};
  assert.equal(bookingEstimate(spring, now).durationMinutes, 23*60);
  assert.equal(bookingEstimate(spring, now).total, 100);
  assert.equal(bookingEstimate(autumn, now).durationMinutes, 25*60);
  assert.equal(bookingEstimate(autumn, now).total, 110);
  const daycare = {...draft('daycare'), arrival:'2027-10-31', start:'00:00', end:'23:00'};
  assert.equal(validateBooking('dates', daycare, now).end, 'overnightRequired');
  assert.equal(bookingEstimate(daycare, now), null);
  assert.equal((await handler()(request(payload(daycare)))).status, 400);
});

test('rejects forged prices and unapproved short-service durations', async () => {
  for (const service of ['walk','visit']) {
    const input = payload({...draft(service), duration:'45'});
    assert.equal(bookingEstimate({...draft(service), duration:'45'}, now), null);
    assert.equal((await handler()(request(input))).status, 400);
    const valid = payload(draft(service));
    for (const field of ['total','estimate','estimatedPrice']) {
      assert.equal((await handler()(request({...valid, booking:{...valid.booking, [field]:1}}))).status, 400);
    }
  }
});

test('puts the same server-calculated duration and capped charges in both emails', async () => {
  const emails = [];
  const post = handler(async (kind, booking) => emails.push(bookingEmail(kind, booking)));
  const input = {...draft(), departure:'2027-02-03', end:'20:00', communicationLanguage:'fr'};
  assert.equal((await post(request(payload(input)))).status, 200);
  assert.match(emails[0].text, /Duration: 32 h[\s\S]*Base price: 100 lei[\s\S]*capped at 65 lei[\s\S]*Estimated total: 165 lei[\s\S]*Travel costs:/);
  assert.match(emails[1].text, /Durée: 32 h[\s\S]*Tarif de base: 100 lei[\s\S]*plafonné à 65 lei[\s\S]*Total estimé: 165 lei[\s\S]*Frais de déplacement:/);
});

test('rejects invalid dates, DST gaps and incoherent periods', async () => {
  const post = handler();
  for (const changes of [{arrival:'2026-01-10'}, {departure:'2027-02-02'}, {arrival:'2027-02-31'}, {start:'25:00'}]) {
    assert.equal((await post(request(payload({...draft(), ...changes})))).status, 400);
  }
  const clock = new Date('2027-03-20T00:00:00Z');
  assert.equal(validateBooking('dates', {...draft('daycare'), arrival:'2027-03-28', start:'03:30'}, clock).start, 'time');
});

test('requires a phone for email and WhatsApp and refuses other contact methods', async () => {
  const post = handler();
  for (const changes of [{phone:''}, {method:'whatsapp', phone:''}, {method:'phone'}, {phone:'20'}]) {
    assert.equal((await post(request(payload({...draft(), ...changes})))).status, 400);
  }
  for (const phone of ['+33 6 12 34 56 78', '0040 700 000 000']) {
    assert.equal((await handler()(request(payload({...draft(), phone})))).status, 200);
  }
});

test('validates conditional fields and rejects unexpected prices, headers and overlong text', async () => {
  const post = handler();
  const walk = payload(draft('walk'));
  for (const booking of [
    {...walk.booking, area:''}, {...walk.booking, vaccinations:'yes'}, {...walk.booking, medicationDetails:'unexpected'},
    {...walk.booking, estimatedPrice:1}, {...walk.booking, anything:'x'.repeat(2001)},
    {...walk.booking, email:'alex@example.com\r\nBcc: other@example.com'},
  ]) {
    assert.equal((await post(request({...walk, booking}))).status, 400);
  }
  assert.equal((await post(request({...walk, recipient:'other@example.com'}))).status, 400);
  assert.equal((await post(request('x'.repeat(25000)))).status, 413);
  assert.equal((await post(request('{'))).status, 400);
});

test('checks origin, request type, public challenge and rate limits', async () => {
  const post = handler(async () => {}, async (token) => token === 'valid-token');
  const body = payload();
  assert.equal((await post(request(body, {origin:'https://example.com'}))).status, 403);
  assert.equal((await post(request(body, {'Content-Type':'text/plain'}))).status, 415);
  assert.equal((await post(request(body))).status, 403);
  for (let i=0; i<3; i++) {
    assert.equal((await post(request({...payload(), token:'valid-token'}))).status, 200);
  }
  assert.equal((await post(request({...payload(), token:'valid-token'}))).status, 429);
  assert.equal((await createBookingHandler(null)(request(body))).status, 503);
});

test('deduplicates in-flight and completed submissions and preserves partial delivery', async () => {
  const calls = [];
  let unblock;
  let entered;
  const started = new Promise((resolve) => {entered = resolve;});
  const pause = new Promise((resolve) => {unblock = resolve;});
  const post = handler(async (kind) => {
    calls.push(kind);
    if (kind === 'admin') { entered(); await pause; }
    else throw new Error('simulated acknowledgement failure');
  });
  const body = payload();
  const first = post(request(body));
  await started;
  assert.equal((await post(request(body))).status, 409);
  unblock();
  const received = await (await first).json();
  assert.equal(received.acknowledgement, 'failed');
  assert.deepEqual(await (await post(request(body))).json(), received);
  assert.deepEqual(calls, ['admin', 'customer']);
});

test('stops before acknowledgement when the administrator message fails', async () => {
  const calls = [];
  const post = handler(async (kind) => { calls.push(kind); throw new Error('simulated SMTP failure'); });
  const result = await post(request(payload()));
  assert.equal(result.status, 502);
  assert.deepEqual(await result.json(), {ok:false, code:'delivery'});
  assert.deepEqual(calls, ['admin']);
});

test('escapes user data in both localized mail templates and includes a plain-text copy', async () => {
  for (const [locale, greeting] of [['en', 'Hi'], ['fr', 'Bonjour'], ['ro', 'Bună']]) {
    const calls = [];
    const post = handler(async (kind, booking) => calls.push([kind, bookingEmail(kind, booking)]));
    const input = {...draft(), communicationLanguage: locale, dogName:'<img src=x>', anything:'<script>test</script>'};
    assert.equal((await post(request(payload(input, locale)))).status, 200);
    const [[,admin],[,customer]] = calls;
    assert.ok(admin.html.includes('&lt;script&gt;test&lt;/script&gt;'));
    assert.ok(admin.text.includes(input.anything));
    assert.ok(customer.text.includes(greeting));
    assert.ok(customer.html.includes('&lt;img src=x&gt;'));
    assert.ok(!customer.html.includes('<img src=x>'));
    assert.ok(!customer.text.includes(input.anything));
  }
});

test('shares the short Bucharest-dated reference and keeps an independent server UUID', async () => {
  const deliveries = [];
  const evening = new Date('2027-01-10T23:30:00Z');
  const post = createBookingHandler({origin, host, send: async (_kind, booking) => deliveries.push(booking)}, () => evening);
  const input = payload();
  const result = await (await post(request(input))).json();
  assert.match(result.reference, /^CP-20270111-[0-9A-F]{8}$/);
  assert.deepEqual(Object.keys(result).sort(), ['acknowledgement', 'ok', 'reference']);
  assert.match(deliveries[0].id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.notEqual(deliveries[0].id, input.requestId);
  assert.equal(deliveries[0].id, deliveries[1].id);
  assert.ok(deliveries.every(({reference}) => reference === result.reference));
  assert.ok(deliveries.every((entry) => bookingEmail('customer', entry).text.includes(result.reference)));
});

test('groups admin details and keeps age on one localized row in both emails', async () => {
  const ageRows = {en: 'Age: 9 months', fr: 'Âge: 9 mois', ro: 'Vârstă: 9 luni'};
  for (const [locale, ageRow] of Object.entries(ageRows)) {
    const calls = [];
    const post = handler(async (kind, booking) => calls.push(bookingEmail(kind, booking)));
    const input = {...draft(), communicationLanguage: locale, age:'9', ageUnit:'months', routines:'Early breakfast', bite:'yes', biteDetails:'Context',
      medication:'yes', medicationDetails:'Care instructions', concerns:'Health notes'};
    assert.equal((await post(request(payload(input, locale)))).status, 200);
    const [admin, customer] = calls;
    for (const heading of ['Service', 'Dates', 'You', 'Your dog', 'Behaviour and sociability', 'Health and wellbeing', 'Routines and extra information']) {
      assert.match(admin.html, new RegExp('>' + heading + '</h2>'));
    }
    assert.match(admin.text, /Age: 9 months/);
    assert.match(admin.text, /Behaviour and sociability[\s\S]*Context[\s\S]*Health and wellbeing[\s\S]*Care instructions[\s\S]*Routines and extra information[\s\S]*Early breakfast/);
    assert.doesNotMatch(admin.text, /Age unit:/);
    assert.ok(customer.text.includes(ageRow));
    assert.doesNotMatch(customer.text, /Care instructions|Early breakfast/);
  }
});

test('links international numbers only in the administrator email', async () => {
  for (const [phone, digits] of [['+33 6 12 34 56 78', '33612345678'], ['0040 (700) 000-000', '40700000000'], ['0700 000 000', null]]) {
    const calls = [];
    const post = handler(async (kind, booking) => calls.push(bookingEmail(kind, booking)));
    assert.equal((await post(request(payload({...draft(), phone})))).status, 200);
    const [admin, customer] = calls;
    assert.ok(admin.text.includes(phone));
    if (digits) {
      assert.ok(admin.html.includes(`href="https://wa.me/${digits}"`));
      assert.ok(admin.text.includes(`https://wa.me/${digits}`));
    } else assert.doesNotMatch(admin.html, /wa\.me/);
    assert.doesNotMatch(customer.html, /wa\.me/);
  }
});

test('requires a supported communication language independently of the website language', async () => {
  const post = handler(async () => { throw new Error('Invalid booking reached delivery'); });
  const input = payload();
  for (const communicationLanguage of ['', 'de', 'RO', undefined]) {
    const invalid = {...input, booking: {...input.booking, communicationLanguage}};
    assert.equal((await post(request(invalid))).status, 400);
  }
  assert.equal((await post(request({...input, locale: 'de'}))).status, 400);
  assert.equal(validateBooking('owner', {...draft(), communicationLanguage: ''}, now).communicationLanguage, 'required');
});

test('keeps internal mail in English and sends acknowledgements in the requested language', async () => {
  for (const [site, preferred, siteName, preferredName] of [
    ['fr', 'ro', 'French', 'Romanian'],
    ['en', 'fr', 'English', 'French'],
    ['ro', 'en', 'Romanian', 'English'],
  ]) {
    const emails = [];
    const post = handler(async (kind, booking) => emails.push(bookingEmail(kind, booking)));
    const transmitted = payload({...draft(), communicationLanguage: preferred, method: 'whatsapp'}, site);
    assert.equal((await post(request(transmitted))).status, 200);
    const [admin, customer] = emails;
    assert.match(admin.html, /<html lang="en">/);
    assert.match(admin.text, new RegExp(`Website language: ${siteName}\\nPreferred communication language: ${preferredName}\\nPreferred contact method: WhatsApp`));
    assert.ok(customer.html.includes(`<html lang="${preferred}">`));
    assert.doesNotMatch(customer.text, /Website language|Preferred contact method/);
  }
});
