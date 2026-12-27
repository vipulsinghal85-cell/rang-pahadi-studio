/**
 * Rang Pahadi Studio: Google Sheets backend for the studio website (version 2).
 *
 * The website reads workshops, gallery photos and reviews from this Sheet,
 * and saves bookings, waitlist names, gift vouchers, reviews and group
 * enquiries into it. Emails go to students (confirmation + reminder) and to you.
 *
 * Upgrading from version 1? Paste this whole file over the old one, run
 * "setup" once (your data is kept), then Deploy > Manage deployments >
 * edit (pencil) > Version: New version > Deploy. The web app URL stays the same.
 */

const TAB = { W: 'Workshops', B: 'Bookings', S: 'Settings', O: 'Overview', V: 'Vouchers', C: 'Coupons', L: 'Waitlist', R: 'Reviews', E: 'Enquiries', A: 'Artwork', M: 'Makery', K: 'Commissions', P: 'Aipan entries', F: 'Feedback' };

const HEAD = {
  Workshops: ['ID', 'Title', 'Category', 'Date', 'Start time', 'Duration (min)', 'Seats', 'Price (₹)', 'Price label', 'Level', 'Description', 'Status', 'Photo', 'Title (Hindi)', 'Description (Hindi)'],
  Bookings: ['Booking ID', 'Created', 'Workshop ID', 'Workshop', 'Workshop date', 'Name', 'Phone', 'Seats', 'Amount (₹)', 'Note', 'Source', 'Paid', 'Status', 'Email', 'Code used', 'Discount (₹)', 'Reminder sent', 'UTR'],
  Vouchers: ['Code', 'Created', 'Type', 'Price (₹)', 'Value (₹)', 'Balance (₹)', 'Buyer', 'Buyer phone', 'Buyer email', 'For', 'Message', 'Paid', 'Status', 'Order ref', 'Card sent', 'UTR'],
  Coupons: ['Code', 'Type', 'Value', 'Valid until', 'Max uses', 'Used', 'Active', 'Note'],
  Waitlist: ['Created', 'Workshop ID', 'Workshop', 'Workshop date', 'Name', 'Phone', 'Seats', 'Contacted', 'Type', 'Email', 'Note', 'Notified'],
  Reviews: ['Created', 'Name', 'Workshop', 'Rating', 'Review', 'Show on website'],
  Enquiries: ['Created', 'Name', 'Phone', 'Email', 'Organisation', 'Type', 'People', 'Preferred date', 'Message', 'Handled'],
  Artwork: ['Photo', 'Title', 'Medium', 'Size', 'Price', 'Status', 'Notes'],
  Makery: ['Project', 'Description', 'Includes', 'Price (₹)', 'Usual time (min)', 'Ages', 'Photo', 'Status'],
  Commissions: ['Created', 'Reference', 'Name', 'Phone', 'Email', 'What', 'Size', 'Budget', 'Needed by', 'Occasion', 'Idea', 'Photo', 'Status', 'Notes'],
  Feedback: ['Created', 'Score (0-10)', 'Group', 'Comment', 'Name', 'Phone', 'Done', 'Notes'],
  AipanEntries: ['Created', 'Reference', 'Month', 'Name', 'Phone', 'Instagram', 'OK to feature', 'Adult or guardian', 'Design', 'Winner', 'Notes'],
};
const MAKERY_STARTER = [   // price is per person, per project, materials included
  ['Paint a mini canvas', 'A mountain sunset in acrylics, guided step by step.', '6×6 inch canvas, acrylic colours, brushes, palette, apron', 449, 60, '5+', '', 'Available'],
  ['Aipan coaster pair', 'Kumaoni Aipan patterns in geru red and white on two coasters.', '2 wooden coasters, geru and white paint, fine brushes, sealant', 449, 60, '8+', '', 'Available'],
  ['Decorate a pillar candle', 'Pressed flowers, napkin art and gold details.', '2×4 inch pillar candle, printed napkins, dried flowers, glue, gold pen', 449, 45, '8+', '', 'Available'],
  ['Pour a scented soy candle', 'Pick a scent and pour your own candle. Ready to carry home in about an hour.', 'Soy wax, fragrance oil, glass jar with lid, cotton wick, label', 599, 60, '12+', '', 'Available'],
  ['Texture art mini canvas', 'Raised palette-knife flowers you can feel.', '6×6 inch canvas, texture paste, palette knives, acrylic colours, apron', 649, 75, '12+', '', 'Available'],
  ['Kids\' wooden ornament', 'A wooden star, heart or animal to hang at home.', 'Wooden shape, kid-safe colours, brushes, ribbon', 299, 30, '5+', '', 'Available'],
];
const CATEGORIES = ['Traditional Indian art', 'Painting & drawing', 'Mixed media & texture', 'Candle making', 'Handicrafts', 'Kids'];
const NEW_TAGLINE = "Hands-on art workshops in the Doon valley: Aipan, painting, texture art, candle making, block printing and kids' classes. All materials included.";
const NEW_TAGLINE_HI = 'दून घाटी में हाथों से कला सीखिए: ऐपण, पेंटिंग, टेक्सचर आर्ट, मोमबत्ती बनाना, ठप्पा छपाई और बच्चों की कक्षाएँ। सारी सामग्री शामिल।';
const PUBLIC_SETTINGS = ['name', 'tagline', 'taglineHi', 'city', 'address', 'hours', 'whatsapp', 'upi', 'upiName', 'email', 'about', 'aboutHi',
  'artistName', 'artistRole', 'artistBio', 'artistQuote', 'artistRoleHi', 'artistBioHi', 'artistQuoteHi', 'artistNameHi', 'mapsUrl', 'googleReviewUrl', 'voucherAmounts', 'passPrice', 'passValue', 'siteUrl', 'parking', 'cancelPolicy', 'instagram', 'makeryHours', 'makeryPlace'];

/* ================================================================ web */

function doGet() {
  try {
    const hit = CacheService.getScriptCache().get(PUBLIC_CACHE);
    if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
    return json_(refreshPublicCache_());
  }
  catch (err) { return json_({ ok: false, error: 'server', message: String(err) }); }
}

/* ===================================================== fast page loads
 * Building the website's data reads every tab and the Drive photo folders,
 * which takes Google several seconds. A ready-made copy is kept in the cache
 * so visitors get it almost instantly:
 *  - warmCache runs every 5 minutes (setup installs it) and rebuilds the copy;
 *  - a booking, review, voucher, waitlist or enquiry, and any edit you make in
 *    the Sheet, throw the copy away so the next visitor sees fresh data.
 */
const PUBLIC_CACHE = 'public-data-v1';
function refreshPublicCache_() {
  const data = publicData_(true);
  try { CacheService.getScriptCache().put(PUBLIC_CACHE, JSON.stringify(data), 1200); } catch (e) {} // 20 min; warmCache renews it every 5
  return data;
}
function clearPublicCache_() { try { CacheService.getScriptCache().remove(PUBLIC_CACHE); } catch (e) {} }
function warmCache() { refreshPublicCache_(); try { maybeDailyDigest_(); } catch (e) {} try { sendPaidVouchers_(); } catch (e) {} try { notifyBookingsOpen_(); } catch (e) {} try { expireUnpaidBookings_(); } catch (e) {} }

/* Gift cards go out by themselves: within 5 minutes of you ticking Paid in Vouchers, the buyer is emailed their card
 * (if they gave an email) and you get an email with a one-tap WhatsApp button to send it to them too.
 * "Card sent" records when, so nothing is sent twice. */
function sendPaidVouchers_() {
  const sh = sheet_(TAB.V); if (!sh || sh.getLastRow() < 2) return;
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(h => String(h).trim());
  if (!head.includes('Card sent')) ensure_(SpreadsheetApp.getActive(), TAB.V, HEAD.Vouchers);
  const rows = readTable_(sh), sentCol = colOf_(sh, 'Card sent');
  const todo = rows.map((r, i) => ({ r, i })).filter(x => x.r['Paid'] === true && !x.r['Card sent'] && x.r['Code'] && String(x.r['Status']).toLowerCase() !== 'cancelled');
  if (!todo.length) return;
  const s = readSettings_(), site = String(s.siteUrl || 'https://rangpahadistudio.in').replace(/\/$/, ''), studio = s.name || 'Rang Pahadi Studio';
  todo.slice(0, 10).forEach(({ r, i }) => {
    const code = String(r['Code']), ref = String(r['Order ref'] || ''), value = Number(r['Value (₹)']) || 0;
    const buyer = String(r['Buyer'] || ''), first = buyer.split(' ')[0] || 'there', forName = String(r['For'] || ''), email = String(r['Buyer email'] || '').trim();
    const ph = String(r['Buyer phone'] || '').replace(/\D/g, '').slice(-10);
    const link = ref && ph ? `${site}/?giftcard=${ref}&p=${ph}` : site;
    const amount = '₹' + value.toLocaleString('en-IN');
    let emailed = false;
    if (email && /@/.test(email)) {
      const html = `<div style="font-family:Arial,sans-serif;max-width:560px;color:#1f1a17">
        <p>Hi ${first},</p><p>Thank you! Your payment is confirmed. Here is your gift card${forName ? ' for ' + forName : ''}:</p>
        <div style="background:#9b3a22;color:#fff;border-radius:16px;padding:28px 30px;margin:16px 0">
          <div style="font-size:13px;font-weight:bold;letter-spacing:1px">${studio.toUpperCase()} · GIFT VOUCHER</div>
          <div style="font-size:52px;font-weight:800;margin:10px 0 0">${amount}</div>
          <div style="font-size:22px;font-style:italic;margin:2px 0 18px">${forName ? 'for ' + forName : 'to spend on any workshop'}</div>
          ${r['Message'] ? `<div style="font-size:15px;margin:0 0 18px">${String(r['Message']).replace(/</g, '&lt;')}</div>` : ''}
          <div style="background:#fffaf2;color:#1f1a17;border-radius:12px;padding:12px 16px;display:inline-block">
            <div style="font-size:11px;font-weight:bold">CODE</div><div style="font-size:26px;font-weight:800">${code}</div></div></div>
        <p>Enter the code when booking any workshop at <a href="${site}">${site.replace(/^https?:\/\//, '')}</a>.</p>
        <p><a href="${link}">Open and save the card as a picture</a> to share it on WhatsApp.</p>
        <p>${studio}</p></div>`;
      try { MailApp.sendEmail({ to: email, subject: `Your ${studio} gift card (${amount})`, htmlBody: html, name: studio }); emailed = true; } catch (e) {}
    }
    const waText = `Hi ${first}! Thank you, your payment is confirmed. Here is your ${studio} gift card${forName ? ' for ' + forName : ''} (${amount}):\n${link}\nCode: ${code}\nEnter it when booking any workshop.`;
    const wa = ph ? `https://wa.me/91${ph}?text=${encodeURIComponent(waText)}` : '';
    notifyOwner_(s, `Gift card ready: ${ref || code} for ${buyer}`,
      `${buyer} paid for a ${amount} gift card${forName ? ' for ' + forName : ''}. ${emailed ? 'The card was emailed to ' + email + '.' : 'They gave no email, so please send it on WhatsApp.'}\n\n` +
      (wa ? `Send it on WhatsApp (one tap):\n${wa}\n` : '') + `\nCard link: ${link}\nCode: ${code}`);
    sh.getRange(i + 2, sentCol).setValue(new Date());
  });
}

/* ============================================ daily summary email
 * The website sends an anonymous "ping" once per visit, and once when someone first draws in the Aipan
 * or texture tool (no names, numbers or other personal data). Counts are kept per day (India time).
 * Every morning after 8 AM, warmCache (which already runs every 5 minutes) emails a summary of the
 * previous day to notifyEmail, once. No extra trigger to set up. */
function ping_(d) {
  const kind = ({ visit: 'visit', aipan: 'aipan', texture: 'texture', sheet: 'sheet', cookieyes: 'cookieyes', cookieno: 'cookieno' })[String(d.kind)];
  if (!kind || limited_('ping', 600, 600)) return { ok: true };
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(3000)) return { ok: true };
  try {
    const props = PropertiesService.getScriptProperties(), key = 'stats-' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd');
    const s = JSON.parse(props.getProperty(key) || '{}'); s[kind] = (s[kind] || 0) + 1; props.setProperty(key, JSON.stringify(s));
  } finally { lock.releaseLock(); }
  return { ok: true };
}
/* Optional: visitors' approximate cities, from Google Analytics (anonymous, city level only; no IP addresses).
 * Needs two things in Apps Script: Services (+) → "Google Analytics Data API", and a Settings row
 * gaPropertyId = the numeric Property ID from Google Analytics → Admin → Property details. */
function gaCities_(s, day) {
  if (!s.gaPropertyId) return [];
  if (typeof AnalyticsData === 'undefined') return ['(For visitor cities: in Apps Script add Services → Google Analytics Data API.)', ''];
  const report = (extra) => AnalyticsData.Properties.runReport(Object.assign({ dateRanges: [{ startDate: day, endDate: day }],
    dimensions: [{ name: 'city' }], limit: 8 }, extra), 'properties/' + String(s.gaPropertyId).replace(/\D/g, ''));
  const list = r => (r.rows || []).filter(x => x.dimensionValues[0].value !== '(not set)').map(x => `${x.dimensionValues[0].value} ${x.metricValues[0].value}`).join(', ');
  try {
    const visits = list(report({ metrics: [{ name: 'activeUsers' }], orderBys: [{ metric: { metricName: 'activeUsers' }, desc: true }] }));
    const sheets = list(report({ metrics: [{ name: 'eventCount' }], orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }],
      dimensionFilter: { filter: { fieldName: 'eventName', stringFilter: { value: 'colouring_sheet_download' } } } }));
    const tries = list(report({ metrics: [{ name: 'eventCount' }], orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }],
      dimensionFilter: { orGroup: { expressions: ['try_aipan', 'try_texture'].map(v => ({ filter: { fieldName: 'eventName', stringFilter: { value: v } } })) } } }));
    return ['Where visitors came from (Google Analytics, approximate city):',
      `  Visitors: ${visits || 'no city data yet'}`, `  Tried Aipan or texture: ${tries || '-'}`, `  Colouring sheet downloads: ${sheets || '-'}`, ''];
  } catch (e) { return ['(Could not read Google Analytics: ' + String(e.message || e).slice(0, 300) + ')', '']; }
}
/* Run this by hand in Apps Script (choose testAnalytics, then Run) to check Google Analytics access.
 * The result appears in the Execution log. */
function testAnalytics() {
  const day = Utilities.formatDate(new Date(Date.now() - 864e5), 'Asia/Kolkata', 'yyyy-MM-dd');
  const s = readSettings_();
  try {
    const r = AnalyticsData.Properties.runReport({ dateRanges: [{ startDate: day, endDate: day }], dimensions: [{ name: 'city' }],
      metrics: [{ name: 'activeUsers' }] }, 'properties/' + String(s.gaPropertyId).replace(/\D/g, ''));
    Logger.log('Working. Visitors by city yesterday: ' + JSON.stringify((r.rows || []).map(x => x.dimensionValues[0].value + ' ' + x.metricValues[0].value)));
  } catch (e) { Logger.log('Error: ' + (e.message || e)); }
}
function maybeDailyDigest_() {
  const now = new Date(), hour = Number(Utilities.formatDate(now, 'Asia/Kolkata', 'H'));
  if (hour < 8) return;
  const props = PropertiesService.getScriptProperties();
  const day = Utilities.formatDate(new Date(now.getTime() - 864e5), 'Asia/Kolkata', 'yyyy-MM-dd');
  if (props.getProperty('digestSent') === day) return;
  props.setProperty('digestSent', day);                       // mark first, so a slow run never sends twice
  const s = readSettings_(); if (!s.notifyEmail) return;
  const st = JSON.parse(props.getProperty('stats-' + day) || '{}');
  const rowsOn = name => { const sh = sheet_(name); if (!sh) return 0;
    return readTable_(sh).filter(r => r['Created'] instanceof Date && Utilities.formatDate(r['Created'], 'Asia/Kolkata', 'yyyy-MM-dd') === day).length; };
  const n = { bookings: rowsOn(TAB.B), entries: rowsOn(TAB.P), commissions: rowsOn(TAB.K), enquiries: rowsOn(TAB.E),
    reviews: rowsOn(TAB.R), waitlist: rowsOn(TAB.L), vouchers: rowsOn(TAB.V) };
  const fbRows = (() => { const sh = sheet_(TAB.F); if (!sh) return [];
    return readTable_(sh).filter(r => r['Created'] instanceof Date && Utilities.formatDate(r['Created'], 'Asia/Kolkata', 'yyyy-MM-dd') === day); })();
  const fbPro = fbRows.filter(r => r['Group'] === 'Promoter').length, fbDet = fbRows.filter(r => r['Group'] === 'Detractor').length;
  const fbNps = fbRows.length ? Math.round((fbPro - fbDet) * 100 / fbRows.length) : 0;
  const fbComments = fbRows.filter(r => r['Comment']).slice(0, 5).map(r => `  ${r['Score (0-10)']}/10: ${String(r['Comment']).slice(0, 200)}`);
  let week = { visit: 0, aipan: 0, texture: 0 };
  for (let i = 1; i <= 7; i++) { const k = 'stats-' + Utilities.formatDate(new Date(now.getTime() - i * 864e5), 'Asia/Kolkata', 'yyyy-MM-dd');
    const w = JSON.parse(props.getProperty(k) || '{}'); week.visit += w.visit || 0; week.aipan += w.aipan || 0; week.texture += w.texture || 0; }
  const pretty = Utilities.formatDate(new Date(now.getTime() - 864e5), 'Asia/Kolkata', 'EEEE d MMMM');
  const lines = [
    `Yesterday (${pretty}) on rangpahadistudio.in`, '',
    `Visits:                 ${st.visit || 0}`,
    `Tried Aipan:            ${st.aipan || 0}`,
    `Tried texture art:      ${st.texture || 0}`,
    `Colouring sheet downloads: ${st.sheet || 0}`,
    `Cookie box: ${st.cookieyes || 0} allowed, ${st.cookieno || 0} said no (the rest ignored it)`, '',
    `Aipan challenge entries: ${n.entries}`,
    `Bookings:               ${n.bookings}`,
    `Custom artwork requests: ${n.commissions}`,
    `Group enquiries:        ${n.enquiries}`,
    `Waitlist sign-ups:      ${n.waitlist}`,
    `Gift vouchers ordered:  ${n.vouchers}`,
    `New reviews:            ${n.reviews}`,
    `Feedback (0-10):        ${fbRows.length}${fbRows.length ? ` · NPS ${fbNps > 0 ? '+' : ''}${fbNps} (${fbPro} promoters, ${fbRows.length - fbPro - fbDet} passives, ${fbDet} detractors)` : ''}`, ...fbComments, '',
    `Last 7 days: ${week.visit} visits, ${week.aipan} tried Aipan, ${week.texture} tried texture art.`, '',
    ...gaCities_(s, day),
    'Visits are counted once per browser session and are anonymous. Details of every entry, booking and request are in your Google Sheet.'];
  try { MailApp.sendEmail(s.notifyEmail, `Rang Pahadi yesterday: ${st.visit || 0} visits, ${st.aipan || 0} tried Aipan, ${n.entries + n.bookings + n.commissions + n.enquiries} new entries`, lines.join('\n')); } catch (e) {}
  // keep 60 days of counts
  props.getKeys().filter(k => k.indexOf('stats-') === 0 && k.slice(6) < Utilities.formatDate(new Date(now.getTime() - 60 * 864e5), 'Asia/Kolkata', 'yyyy-MM-dd')).forEach(k => props.deleteProperty(k));
}

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad_request' }); }
  if (d.website) return json_({ ok: true, id: 'RP-OK', amount: 0 }); // spam bot trap
  const act = String(d.action || 'book');
  if (act === 'ping') return json_(ping_(d));   // anonymous visit counter: own limit, and never clears the public cache
  const busy = { ok: false, error: 'busy', message: 'Too many requests just now. Please try again in a few minutes, or message us on WhatsApp.' };
  if (limited_('all', 80, 600)) return json_(busy);                                     // whole site: 80 requests per 10 minutes
  const ph = phone_(d.phone).replace(/\D/g, '').slice(-10);
  if (ph && act !== 'checkCode' && limited_(act + '-' + ph, act === 'book' || act === 'giftCard' ? 6 : 3, 3600)) return json_(busy);   // per phone number, per hour
  if (act !== 'checkCode' && act !== 'feedback' && act !== 'giftCard' && act !== 'paidClaim') clearPublicCache_(); // seat counts, reviews etc. may change
  try {
    if (act === 'book') return json_(book_(d));
    if (act === 'checkCode') return json_(checkCode_(d));
    if (act === 'waitlist') return json_(waitlist_(d));
    if (act === 'voucher') return json_(voucher_(d));
    if (act === 'giftCard') return json_(giftCard_(d));
    if (act === 'paidClaim') return json_(paidClaim_(d));
    if (act === 'review') return json_(review_(d));
    if (act === 'enquiry') return json_(enquiry_(d));
    if (act === 'commission') return json_(commission_(d));
    if (act === 'aipanEntry') return json_(aipanEntry_(d));
    if (act === 'feedback') return json_(feedback_(d));
    return json_({ ok: false, error: 'unknown_action' });
  } catch (err) {
    return json_({ ok: false, error: 'server', message: 'Something went wrong. Please try again or message us on WhatsApp.' });
  }
}

/* ============================================================ actions */

/* Booking and order numbers: 10 random characters (about a trillion combinations), checked against the sheet. */
function uniqueId_(prefix, sh, column) {
  const used = new Set(readTable_(sh).map(r => String(r[column] || '').trim().toUpperCase()));
  for (let i = 0; i < 20; i++) {
    const id = prefix + Utilities.getUuid().replace(/-/g, '').slice(0, 10).toUpperCase();
    if (!used.has(id)) return id;
  }
  return prefix + Utilities.getUuid().replace(/-/g, '').toUpperCase();
}
/* How long an unpaid website booking holds its seats. Settings → paymentHoldHours (default 24). */
function holdHours_(s) { const h = Number((s || readSettings_()).paymentHoldHours); return h > 0 ? h : 24; }

/* Unpaid website bookings older than the hold are marked Expired, which frees their seats, and you get one email
 * listing them. Ticking Paid before then keeps the seat (and sets Status to Confirmed). Runs from warmCache. */
function expireUnpaidBookings_() {
  const sh = sheet_(TAB.B); if (!sh || sh.getLastRow() < 2) return;
  const s = readSettings_(), cutoff = Date.now() - holdHours_(s) * 3600e3;
  const rows = readTable_(sh), col = colOf_(sh, 'Status'), gone = [];
  rows.forEach((r, i) => {
    const created = r['Created'] instanceof Date ? r['Created'].getTime() : 0;
    if (String(r['Source']) !== 'Website' || r['Paid'] === true || String(r['Status']) !== 'Awaiting payment' || !created || created > cutoff) return;
    sh.getRange(i + 2, col).setValue('Expired');
    gone.push(`${r['Booking ID']} · ${r['Name']} (${String(r['Phone']).replace(/^'/, '')}) · ${r['Workshop']} on ${r['Workshop date']} · ${r['Seats']} seat(s)`);
  });
  if (gone.length) { clearPublicCache_();
    notifyOwner_(s, `${gone.length} unpaid booking${gone.length > 1 ? 's' : ''} expired`, `No payment arrived within ${holdHours_(s)} hours, so these seats are free again:\n\n${gone.join('\n')}\n\nIf someone has paid after all, tick Paid and set Status back to Confirmed.`); }
}

function book_(d) {
  const wid = clean_(d.workshopId, 40), name = clean_(d.name, 80), phone = phone_(d.phone);
  const email = email_(d.email), note = clean_(d.note, 300), seats = Math.floor(Number(d.seats));
  const code = clean_(d.code, 30).toUpperCase();
  if (!wid || !name) return { ok: false, error: 'missing', message: 'Please add your name.' };
  if (phone.replace(/\D/g, '').length < 10) return { ok: false, error: 'phone', message: 'Please add a 10-digit mobile number.' };
  if (!(seats >= 1 && seats <= 10)) return { ok: false, error: 'seats', message: 'Choose between 1 and 10 seats.' };

  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const data = publicData_(false);
    const w = data.workshops.find(x => x.id === wid);
    if (!w || w.status === 'cancelled') return { ok: false, error: 'not_found', message: 'This workshop is no longer open for booking.' };
    const opens = bookingOpens_(w.date);
    if (Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd') < opens) return { ok: false, error: 'not_open', message: 'Bookings for this workshop open on ' + Utilities.formatDate(new Date(opens + 'T12:00:00+05:30'), 'Asia/Kolkata', 'EEE d MMM') + '. Tap “I’m interested” and we’ll tell you first.' };
    const left = w.status === 'full' ? 0 : w.seats - w.booked;
    if (seats > left) return { ok: false, error: 'full', left: Math.max(0, left), message: left > 0 ? `Only ${left} seat${left > 1 ? 's are' : ' is'} left.` : 'This workshop is fully booked.' };

    const gross = seats * w.price;
    let discount = 0, codeLabel = '';
    if (code) {
      const c = evalCode_(code, gross);
      if (!c.ok) return c;
      discount = c.discount; codeLabel = c.label;
      c.commit(); // count the coupon use / deduct the voucher balance
    }
    const amount = Math.max(0, gross - discount);
    const sh = sheet_(TAB.B);
    const id = uniqueId_('RP-', sh, 'Booking ID');
    appendByHeader_(sh, {
      'Booking ID': id, 'Created': new Date(), 'Workshop ID': wid, 'Workshop': w.title, 'Workshop date': w.date,
      'Name': name, 'Phone': "'" + phone, 'Seats': seats, 'Amount (₹)': amount, 'Note': note, 'Source': 'Website',
      'Paid': amount === 0, 'Status': amount === 0 ? 'Confirmed' : 'Awaiting payment', 'Email': email, 'Code used': code, 'Discount (₹)': discount,
    });
    sh.getRange(sh.getLastRow(), colOf_(sh, 'Paid')).insertCheckboxes().setValue(amount === 0);

    const settings = readSettings_();
    notifyOwner_(settings, `New booking ${id}: ${w.title}`,
      `${name} (${phone}${email ? ', ' + email : ''}) booked ${seats} seat(s) for ${w.title} on ${w.date} at ${w.start}.\n` +
      `Amount: ₹${amount}${discount ? ` (₹${discount} off with ${code})` : ''}\nNote: ${note || '-'}`);
    // The booking is saved: an email problem (bad address, daily quota) must not turn this into an error,
    // or the visitor would retry and book twice.
    if (email) { try { sendBookingEmail_(settings, { id, w, name, email, seats, amount, discount, code }, false); } catch (e) {} }
    return { ok: true, id, amount, discount, codeLabel, holdHours: amount > 0 ? holdHours_(settings) : 0 };
  } finally { lock.releaseLock(); }
}

function checkCode_(d) {
  const code = clean_(d.code, 30).toUpperCase(), amount = Number(d.amount) || 0;
  if (!code) return { ok: false, error: 'code', message: 'Enter a code.' };
  const c = evalCode_(code, amount);
  if (!c.ok) return c;
  return { ok: true, discount: c.discount, label: c.label };
}

/** Looks up a coupon or gift voucher. Returns {ok, discount, label, commit()} or {ok:false, message}. */
function evalCode_(code, amount) {
  // Security: after 30 wrong codes in 10 minutes (from anyone), pause code checks so codes can't be guessed by brute force
  try { if (Number(CacheService.getScriptCache().get('rl-codefail') || 0) > 30) return { ok: false, error: 'busy', message: 'Too many wrong codes were tried. Please try again in 10 minutes.' }; } catch (e) {}
  const tz = tz_(), today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  // Coupons
  const cs = sheet_(TAB.C), crows = readTable_(cs);
  const ci = crows.findIndex(r => String(r['Code']).trim().toUpperCase() === code);
  if (ci >= 0) {
    const r = crows[ci];
    if (r['Active'] !== true) return { ok: false, error: 'code', message: 'This code is not active.' };
    const until = fmtDate_(r['Valid until'], tz);
    if (until && until < today) return { ok: false, error: 'code', message: 'This code has expired.' };
    const used = Number(r['Used']) || 0, max = Number(r['Max uses']) || 0;
    if (max && used >= max) return { ok: false, error: 'code', message: 'This code has been fully used.' };
    const pct = String(r['Type']).includes('%'), val = Number(r['Value']) || 0;
    const discount = Math.min(amount, Math.round(pct ? amount * val / 100 : val));
    return { ok: true, discount, label: pct ? `${val}% off` : `₹${val} off`,
      commit: () => cs.getRange(ci + 2, colOf_(cs, 'Used')).setValue(used + 1) };
  }
  // Gift vouchers and workshop passes
  const vs = sheet_(TAB.V), vrows = readTable_(vs);
  const vi = vrows.findIndex(r => String(r['Code']).trim().toUpperCase() === code);
  if (vi >= 0) {
    const r = vrows[vi];
    if (r['Paid'] !== true) return { ok: false, error: 'code', message: 'This voucher becomes active once its payment is confirmed by the studio.' };
    if (String(r['Status']).toLowerCase() === 'cancelled') return { ok: false, error: 'code', message: 'This voucher is no longer valid.' };
    const bal = Number(r['Balance (₹)']) || 0;
    if (bal <= 0) return { ok: false, error: 'code', message: 'This voucher has no balance left.' };
    const discount = Math.min(amount, bal);
    return { ok: true, discount, label: `${r['Type'] || 'Voucher'} · ₹${bal} balance`,
      commit: () => vs.getRange(vi + 2, colOf_(vs, 'Balance (₹)')).setValue(bal - discount) };
  }
  limited_('codefail', 1e9, 600);   // count wrong codes; see evalCode_'s first line
  return { ok: false, error: 'code', message: 'We couldn’t find that code. Check the spelling.' };
}

/* Bookings open 14 days before a workshop (same rule as bookingOpens in app.js). Launch rule: only the 20 Dec
 * workshop opened first; anything after it opens no earlier than 21 Dec. */
function bookingOpens_(date) {
  const p = String(date).split('-').map(Number), d = new Date(Date.UTC(p[0], p[1] - 1, p[2]) - 14 * 864e5);
  let o = Utilities.formatDate(d, 'UTC', 'yyyy-MM-dd');
  if (String(date) > '2026-12-20' && o < '2026-12-21') o = '2026-12-21';
  return o;
}

/* Waitlist (fully booked) and "I'm interested" (bookings not open yet) both land in the Waitlist tab; Type tells them apart. */
function waitlist_(d) {
  const wid = clean_(d.workshopId, 40), name = clean_(d.name, 80), phone = phone_(d.phone), seats = Math.max(1, Math.min(10, Math.floor(Number(d.seats)) || 1));
  const interest = d.kind === 'interest', email = email_(d.email), note = clean_(d.note, 300);
  if (!name || phone.replace(/\D/g, '').length < 10) return { ok: false, error: 'missing', message: 'Please add your name and a 10-digit mobile number.' };
  if (junkText_(note)) return { ok: false, error: 'junk', message: 'Please write a few real words in the note, or leave it empty.' };
  const w = publicData_(false).workshops.find(x => x.id === wid);
  const sh = ensure_(SpreadsheetApp.getActive(), TAB.L, HEAD.Waitlist);
  appendByHeader_(sh, { 'Created': new Date(), 'Workshop ID': wid, 'Workshop': w ? w.title : wid, 'Workshop date': w ? w.date : '', 'Name': name, 'Phone': "'" + phone, 'Seats': seats, 'Contacted': false,
    'Type': interest ? 'Interested' : 'Waitlist', 'Email': email, 'Note': note });
  sh.getRange(sh.getLastRow(), colOf_(sh, 'Contacted')).insertCheckboxes();
  notifyOwner_(readSettings_(), `${interest ? 'Interested' : 'Waitlist'}: ${w ? w.title : wid}`, interest
    ? `${name} (${phone}${email ? ', ' + email : ''}) is interested in ${seats} seat(s) for ${w ? w.title + ' on ' + w.date : wid}. Bookings open ${w ? bookingOpens_(w.date) : ''}.${note ? '\nNote: ' + note : ''}`
    : `${name} (${phone}) wants ${seats} seat(s) if one opens up.`);
  return { ok: true };
}

/* When a workshop's bookings open, everyone who said "I'm interested" and left an email gets one email with the link,
 * and you get one email listing them all with one-tap WhatsApp links. Runs from warmCache, so within 5 minutes. */
function notifyBookingsOpen_() {
  const sh = sheet_(TAB.L); if (!sh || sh.getLastRow() < 2) return;
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(h => String(h).trim());
  if (!head.includes('Notified')) ensure_(SpreadsheetApp.getActive(), TAB.L, HEAD.Waitlist);
  const today = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd');
  const ws = publicData_(false).workshops, rows = readTable_(sh), col = colOf_(sh, 'Notified');
  const due = rows.map((r, i) => ({ r, i, w: ws.find(x => x.id === String(r['Workshop ID'])) }))
    .filter(x => x.r['Type'] === 'Interested' && !x.r['Notified'] && x.w && x.w.status !== 'cancelled' && x.w.date >= today && bookingOpens_(x.w.date) <= today);
  if (!due.length) return;
  const s = readSettings_(), site = String(s.siteUrl || 'https://rangpahadistudio.in').replace(/\/$/, ''), studio = s.name || 'Rang Pahadi Studio';
  const lines = [];
  due.slice(0, 40).forEach(({ r, i, w }) => {
    const first = String(r['Name'] || '').split(' ')[0] || 'there', email = String(r['Email'] || '').trim(), ph = String(r['Phone'] || '').replace(/\D/g, '').slice(-10);
    const link = `${site}/?cat=${encodeURIComponent(w.category)}#calendar`;
    const msg = `Hi ${first}! Bookings are now open for ${w.title} on ${w.date}. Book your seat here: ${link}`;
    if (email && /@/.test(email)) { try { MailApp.sendEmail({ to: email, subject: `Bookings open: ${w.title}`, body: msg + `\n\n${studio}`, name: studio }); } catch (e) {} }
    lines.push(`${r['Name']} (${ph}) · ${w.title} · ${email ? 'emailed' : 'no email'}${ph ? '\n  WhatsApp: https://wa.me/91' + ph + '?text=' + encodeURIComponent(msg) : ''}`);
    sh.getRange(i + 2, col).setValue(new Date());
  });
  notifyOwner_(s, `Bookings now open: ${due.length} interested ${due.length === 1 ? 'person' : 'people'} to tell`, lines.join('\n\n'));
}

function voucher_(d) {
  const s = readSettings_();
  const kind = d.kind === 'pass' ? 'Workshop pass' : 'Gift voucher';
  const name = clean_(d.name, 80), phone = phone_(d.phone), email = email_(d.email);
  if (!name || phone.replace(/\D/g, '').length < 10) return { ok: false, error: 'missing', message: 'Please add your name and a 10-digit mobile number.' };
  let price, value;
  if (kind === 'Workshop pass') { price = Number(s.passPrice) || 5000; value = Number(s.passValue) || 6000; }
  else {
    let allowed = String(s.voucherAmounts || '').split(/[\s,;\/|]+/).map(Number).filter(n => n >= 100 && n <= 100000);
    if (!allowed.length) allowed = [1000, 1500, 2000, 3000];
    price = value = Math.floor(Number(d.amount));
    if (!(price >= 500 && price <= 50000)) return { ok: false, error: 'amount', message: 'Choose a voucher amount.' };
    if (!allowed.includes(price) && price % 100) return { ok: false, error: 'amount', message: 'Choose a voucher amount.' };
  }
  const code = (kind === 'Workshop pass' ? 'PASS-' : 'GIFT-') + Utilities.getUuid().replace(/-/g, '').slice(0, 8).toUpperCase();   // 8 characters: about 4 billion combinations
  // The buyer gets only an order number now; the card and its code are shown after the studio ticks Paid.
  const sh = ensure_(SpreadsheetApp.getActive(), TAB.V, HEAD.Vouchers);
  const ref = uniqueId_('V-', sh, 'Order ref');
  appendByHeader_(sh, { 'Code': code, 'Created': new Date(), 'Type': kind, 'Price (₹)': price, 'Value (₹)': value, 'Balance (₹)': value,
    'Buyer': name, 'Buyer phone': "'" + phone, 'Buyer email': email, 'For': clean_(d.forName, 80), 'Message': clean_(d.message, 300), 'Paid': false, 'Status': 'Awaiting payment', 'Order ref': ref });
  sh.getRange(sh.getLastRow(), colOf_(sh, 'Paid')).insertCheckboxes();
  const site = String(s.siteUrl || 'https://rangpahadistudio.in').replace(/\/$/, '');
  notifyOwner_(s, `New ${kind} order ${ref}`, `${name} (${phone}) ordered a ${kind} worth ₹${value} for ₹${price}. Order ${ref}, code ${code}.\n` +
    `When the UPI payment arrives, tick Paid in the Vouchers sheet. Within 5 minutes the card is emailed to the buyer, and you get a one-tap WhatsApp message to send it too.`);
  return { ok: true, ref, price, value, kind };
}

/* "I've paid": the buyer types the 12-digit UPI transaction ID (UTR) from their UPI app. It is saved next to the
 * booking or voucher and emailed to you, so you can match it in your bank app and tick Paid. Nothing is marked
 * paid automatically. */
function paidClaim_(d) {
  if (limited_('paidclaim', 60, 3600)) return { ok: false, error: 'busy', message: 'Too many tries just now. Please send a screenshot on WhatsApp instead.' };
  const kind = d.kind === 'voucher' ? 'voucher' : 'booking', id = clean_(d.id, 30).toUpperCase().replace(/\s/g, '');
  const utr = String(d.utr || '').replace(/\D/g, '');
  if (!/^\d{12}$/.test(utr)) return { ok: false, error: 'utr', message: 'The UPI transaction ID (UTR) is 12 digits. You’ll find it in your UPI app under this payment.' };
  const ss = SpreadsheetApp.getActive(), sh = kind === 'voucher' ? ensure_(ss, TAB.V, HEAD.Vouchers) : ensure_(ss, TAB.B, HEAD.Bookings);
  const key = kind === 'voucher' ? 'Order ref' : 'Booking ID';
  const rows = readTable_(sh), i = rows.findIndex(x => String(x[key]).trim().toUpperCase() === id);
  if (i < 0) return { ok: false, error: 'notfound', message: 'We couldn’t find that booking. Please send a screenshot on WhatsApp instead.' };
  const row = rows[i], cell = sh.getRange(i + 2, colOf_(sh, 'UTR')), prev = String(cell.getValue() || '');
  if (prev.indexOf(utr) < 0) cell.setValue(prev ? prev + ', ' + utr : "'" + utr);
  const who = kind === 'voucher' ? row['Buyer'] : row['Name'], amt = kind === 'voucher' ? row['Price (₹)'] : row['Amount (₹)'];
  notifyOwner_(readSettings_(), `Payment reported: ${id} · ₹${amt}`, `${who} says they paid ₹${amt} for ${kind === 'voucher' ? 'gift voucher order' : 'booking'} ${id}.\nUPI transaction ID (UTR): ${utr}\n\nCheck your bank or UPI app for this UTR, then tick Paid in the ${kind === 'voucher' ? 'Vouchers' : 'Bookings'} sheet.`);
  return { ok: true };
}

/* "Get my gift card": order number + the buyer's mobile. The card (with its code) is given only once Paid is ticked. */
function giftCard_(d) {
  if (limited_('giftcard', 60, 3600)) return { ok: false, error: 'busy', message: 'Too many tries just now. Please try again later.' };
  const ref = clean_(d.ref, 20).toUpperCase().replace(/\s/g, ''), ph = phone_(d.phone).replace(/\D/g, '').slice(-10);
  if (!ref || ph.length < 10) return { ok: false, error: 'missing', message: 'Please enter your order number and the mobile number you used.' };
  const sh = sheet_(TAB.V); if (!sh) return { ok: false, error: 'notfound', message: 'We couldn’t find that order.' };
  const row = readTable_(sh).find(x => String(x['Order ref']).trim().toUpperCase() === ref && String(x['Buyer phone']).replace(/\D/g, '').slice(-10) === ph);
  if (!row) return { ok: false, error: 'notfound', message: 'We couldn’t find that order. Check the order number and the mobile number you used.' };
  if (String(row['Status']).toLowerCase() === 'cancelled') return { ok: false, error: 'cancelled', message: 'This order was cancelled. Please message us on WhatsApp.' };
  if (row['Paid'] !== true) return { ok: false, error: 'unpaid', message: 'Your payment isn’t confirmed yet. We’ll message you on WhatsApp as soon as it is.' };
  return { ok: true, code: String(row['Code']), kind: String(row['Type'] || 'Gift voucher'), value: Number(row['Value (₹)']) || 0,
    balance: Number(row['Balance (₹)']) || 0, forName: String(row['For'] || ''), message: String(row['Message'] || '') };
}

function review_(d) {
  const name = clean_(d.name, 60), text = clean_(d.review, 600), rating = Math.max(1, Math.min(5, Math.round(Number(d.rating)) || 5));
  if (!name || text.length < 5) return { ok: false, error: 'missing', message: 'Please add your name and a few words.' };
  const sh = sheet_(TAB.R);
  appendByHeader_(sh, { 'Created': new Date(), 'Name': name, 'Workshop': clean_(d.workshop, 100), 'Rating': rating, 'Review': text, 'Show on website': false });
  sh.getRange(sh.getLastRow(), colOf_(sh, 'Show on website')).insertCheckboxes();
  notifyOwner_(readSettings_(), `New review from ${name}`, `${rating}/5 · ${text}\n\nTick "Show on website" in the Reviews sheet to publish it.`);
  return { ok: true };
}

/* Website feedback from the strip above the footer: thumbs up or down, an optional comment, optional contact.
 * Counted in the daily summary email; a comment that asks for a reply (phone given) is also emailed straight away. */
/* Junk check for free-text comments: same rules as junkText in app.js. */
function junkText_(t){
  const s = String(t||'').trim(); if (!s) return '';
  if (/(https?:\/\/|www\.|\.(com|net|org|in|ru|xyz|top|info|biz|io|co)\b|@[a-z0-9-]+\.[a-z])/i.test(s)) return 'link';
  const chars = s.replace(/\s/g,''), letters = chars.match(/\p{L}|\p{M}/gu) || [];
  if (letters.length < 2 || letters.length / chars.length < 0.5) return 'junk';
  if (chars.length >= 4 && new Set(letters.map(c => c.toLowerCase())).size < 3) return 'junk';
  if (/(.)\1{5,}/u.test(chars)) return 'junk';
  if (/(\p{L}{2})\1{2,}|(\p{L}{3})\2/iu.test(chars)) return 'junk';   // asadadad, asdasd, lololol
  if (/qwert|asdf|zxcv|hjkl|sdfg|dfgh|fghj|ghjk|wert|erty|xcvb|cvbn|vbnm|uiop/i.test(s)) return 'junk';
  if (/[bcdfghjklmnpqrstvwxz]{6,}/i.test(s)) return 'junk';
  if (letters.length >= 4 && /^[asdfghjkl\s.,!?]+$/i.test(s)) return 'junk';   // asdssd, sdasd: only home-row keys
  if (s.split(/\s+/).some(w => w.length > 25)) return 'junk';
  if ((s.match(/\b[a-z]{6,}\b/gi) || []).some(w => !/[aeiouy]/i.test(w))) return 'junk';
  return '';
}
function feedback_(d) {
  const score = Number(d.score);
  if (!(Number.isInteger(score) && score >= 0 && score <= 10)) return { ok: false, error: 'missing', message: 'Please pick a number from 0 to 10.' };
  const group = score >= 9 ? 'Promoter' : score >= 7 ? 'Passive' : 'Detractor';
  if (limited_('feedback', 40, 3600)) return { ok: false, error: 'busy', message: 'Too many messages just now. Please try again later.' };
  const comment = clean_(d.comment, 600), name = clean_(d.name, 60), phone = phone_(d.phone);
  const ph = phone.replace(/\D/g, '').length >= 10 ? "'" + phone : '';
  const jc = junkText_(comment);
  if (jc) return { ok: false, error: 'junk', message: jc === 'link' ? 'Please leave out links and just write a few words.' : 'That doesn’t look like a real comment. Please write a few words, or leave it empty.' };
  if (name && (junkText_(name) || !/^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u.test(name))) return { ok: false, error: 'junk', message: 'Please enter your real name, or leave it empty.' };
  const sh = ensure_(SpreadsheetApp.getActive(), TAB.F, HEAD.Feedback);
  appendByHeader_(sh, { 'Created': new Date(), 'Score (0-10)': score, 'Group': group, 'Comment': comment, 'Name': name, 'Phone': ph, 'Done': false });
  sh.getRange(sh.getLastRow(), colOf_(sh, 'Done')).insertCheckboxes();
  if (ph) notifyOwner_(readSettings_(), `Website feedback ${score}/10 from ${name || 'a visitor'} (wants a reply)`, `${comment || '(no comment)'}\n\nPhone: ${phone}`);
  return { ok: true };
}

function enquiry_(d) {
  const name = clean_(d.name, 80), phone = phone_(d.phone);
  if (!name || phone.replace(/\D/g, '').length < 10) return { ok: false, error: 'missing', message: 'Please add your name and a 10-digit mobile number.' };
  const row = { 'Created': new Date(), 'Name': name, 'Phone': "'" + phone, 'Email': email_(d.email), 'Organisation': clean_(d.org, 100), 'Type': clean_(d.type, 40),
    'People': Math.max(0, Math.floor(Number(d.people)) || 0), 'Preferred date': clean_(d.date, 40), 'Message': clean_(d.message, 600), 'Handled': false };
  const sh = sheet_(TAB.E); appendByHeader_(sh, row); sh.getRange(sh.getLastRow(), colOf_(sh, 'Handled')).insertCheckboxes();
  notifyOwner_(readSettings_(), `Group enquiry: ${row.Type || 'Event'} for ${row.People || '?'} people`,
    `${name} (${phone}${row.Email ? ', ' + row.Email : ''})\nOrganisation: ${row.Organisation || '-'}\nPreferred date: ${row['Preferred date'] || '-'}\n\n${row.Message || ''}`);
  return { ok: true };
}

/* =============================================================== data */

/* "Paint something for me": a custom artwork request. Saved in the Commissions tab (created on first use);
 * a reference photo, if attached, is saved privately in your Google Drive and linked from the row. */
function commission_(d) {
  const name = clean_(d.name, 80), phone = phone_(d.phone);
  if (!name) return { ok: false, error: 'missing', message: 'Please add your name.' };
  if (phone.replace(/\D/g, '').length < 10) return { ok: false, error: 'phone', message: 'Please add a 10-digit mobile number.' };
  const idea = clean_(d.idea, 1200);
  const ref = 'CM-' + Utilities.getUuid().replace(/-/g, '').slice(0, 6).toUpperCase();
  const photoLink = savePhoto_(d.photo, 'commissionFolder', 'Rang Pahadi: commission photos', ref);
  const sh = ensure_(SpreadsheetApp.getActive(), TAB.K, HEAD.Commissions);
  appendByHeader_(sh, { 'Created': new Date(), 'Reference': ref, 'Name': name, 'Phone': "'" + phone, 'Email': email_(d.email),
    'What': clean_(d.what, 80), 'Size': clean_(d.size, 80), 'Budget': clean_(d.budget, 80), 'Needed by': clean_(d.by, 20),
    'Occasion': clean_(d.occasion, 120), 'Idea': idea, 'Photo': photoLink, 'Status': 'New' });
  notifyOwner_(readSettings_(), `New custom artwork request ${ref} from ${name}`,
    `${name} (${phone}${email_(d.email) ? ', ' + email_(d.email) : ''}) would like: ${clean_(d.what, 80) || '-'}\n` +
    `Size: ${clean_(d.size, 80) || '-'} · Budget: ${clean_(d.budget, 80) || '-'} · Needed by: ${clean_(d.by, 20) || '-'}\n` +
    `Occasion: ${clean_(d.occasion, 120) || '-'}\nIdea: ${idea || '-'}${photoLink ? '\nReference photo: ' + photoLink : ''}\n\nReply within 2 days with a price and timeline.`);
  return { ok: true, id: ref };
}

/* Saves an image sent from the website (a data: URL) as a private file in a Drive folder of yours, and
 * returns its link. Only JPEG, PNG or WebP up to ~5 MB; anything else is ignored (returns ''). */
function savePhoto_(dataUrl, folderProp, folderName, base) {
  const m = String(dataUrl || '').match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+\/=]+)$/);
  if (!m || m[2].length >= 7e6) return '';
  try {
    const props = PropertiesService.getScriptProperties();
    let folder; try { folder = DriveApp.getFolderById(props.getProperty(folderProp)); } catch (e) {}
    if (!folder) { folder = DriveApp.createFolder(folderName); props.setProperty(folderProp, folder.getId()); }
    const blob = Utilities.newBlob(Utilities.base64Decode(m[2]), 'image/' + m[1], base + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]));
    return folder.createFile(blob).getUrl();            // private: only you can open it
  } catch (e) { return '(image could not be saved)'; }
}

/* #MyPahadiAipan monthly challenge: a design drawn in the website's Aipan tool, sent straight to the studio.
 * Saved in the "Aipan entries" tab (created on first use) with the design in a private Drive folder. */
function aipanEntry_(d) {
  const name = clean_(d.name, 80), phone = phone_(d.phone);
  if (!name) return { ok: false, error: 'missing', message: 'Please add your name.' };
  if (phone.replace(/\D/g, '').length < 10) return { ok: false, error: 'phone', message: 'Please add a 10-digit mobile number, so we can reach you if you win.' };
  if (d.adult !== true) return { ok: false, error: 'adult', message: 'Please confirm you are 18 or over, or a parent or guardian sending this for a child.' };   // DPDP Act: children's data needs a parent
  if (!/^data:image\//.test(String(d.design || ''))) return { ok: false, error: 'design', message: 'Your design could not be attached. Please try again.' };
  const ref = 'AP-' + Utilities.getUuid().replace(/-/g, '').slice(0, 6).toUpperCase();
  const link = savePhoto_(d.design, 'aipanFolder', 'Rang Pahadi: Aipan challenge entries', ref);
  if (!link || link.charAt(0) === '(') return { ok: false, error: 'design', message: 'Your design could not be saved. Please try again in a minute.' };
  let insta = clean_(d.instagram, 40).replace(/[^\w.@]/g, ''); if (insta && insta.charAt(0) !== '@') insta = '@' + insta;
  const month = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM');
  const sh = ensure_(SpreadsheetApp.getActive(), TAB.P, HEAD.AipanEntries);
  appendByHeader_(sh, { 'Created': new Date(), 'Reference': ref, 'Month': month, 'Name': name, 'Phone': "'" + phone, 'Instagram': insta,
    'OK to feature': d.feature === true ? 'Yes' : 'No', 'Adult or guardian': 'Yes', 'Design': link, 'Winner': '' });
  notifyOwner_(readSettings_(), `New #MyPahadiAipan entry ${ref} from ${name}`,
    `${name} (${phone}${insta ? ', ' + insta : ''}) sent an Aipan design for the ${month} challenge.\nOK to feature on Instagram: ${d.feature === true ? 'Yes' : 'No'}\nDesign: ${link}`);
  return { ok: true, id: ref };
}

function publicData_(withExtras) {
  const tz = tz_();
  const settings = readSettings_();
  const booked = {};
  readTable_(sheet_(TAB.B)).forEach(b => {
    if (['cancelled', 'expired'].includes(String(b['Status']).toLowerCase())) return;
    const k = String(b['Workshop ID']).trim();
    booked[k] = (booked[k] || 0) + (Number(b['Seats']) || 0);
  });
  const today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  const workshops = readTable_(sheet_(TAB.W))
    .filter(w => String(w['ID']).trim() && String(w['Title']).trim())
    .map(w => {
      const id = String(w['ID']).trim();
      return {
        id, title: String(w['Title']).trim(), titleHi: String(w['Title (Hindi)'] || '').trim(),
        category: String(w['Category'] || '').trim(),
        date: fmtDate_(w['Date'], tz), start: fmtTime_(w['Start time'], tz),
        durationMins: Number(w['Duration (min)']) || 0, seats: Number(w['Seats']) || 0, price: Number(w['Price (₹)']) || 0,
        unit: String(w['Price label'] || 'per person').trim(), level: String(w['Level'] || '').trim(),
        description: String(w['Description'] || '').trim(), descriptionHi: String(w['Description (Hindi)'] || '').trim(),
        photo: photoUrl_(w['Photo']),
        status: ({ cancelled: 'cancelled', full: 'full' })[String(w['Status'] || 'Open').trim().toLowerCase()] || 'open',
        booked: booked[id] || 0,
      };
    })
    .filter(w => w.date && w.date >= today)
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));

  const pub = {}; PUBLIC_SETTINGS.forEach(k => { pub[k] = settings[k] || ''; });
  const out = { ok: true, settings: pub, workshops, updated: new Date().toISOString() };
  if (withExtras) {
    out.reviews = readTable_(sheet_(TAB.R)).filter(r => r['Show on website'] === true && String(r['Review']).trim())
      .map(r => ({ name: String(r['Name']).trim(), workshop: String(r['Workshop'] || '').trim(), rating: Number(r['Rating']) || 5, review: String(r['Review']).trim() }))
      .reverse().slice(0, 12);
    out.gallery = gallery_(settings.galleryFolderId);
    out.artworks = artworks_(settings.artworkFolderId);
    out.makery = makery_();
  }
  return out;
}

/** Photos from the Google Drive folder named in Settings > galleryFolderId (newest first, max 24). */
function gallery_(folderRef) {
  const id = driveId_(folderRef);
  if (!id) return [];
  const cache = CacheService.getScriptCache(), key = 'gallery-' + id;
  const hit = cache.get(key); if (hit) return JSON.parse(hit);
  const list = [];
  try {
    const it = DriveApp.getFolderById(id).getFiles();
    while (it.hasNext()) {
      const f = it.next();
      if (!/^image\//.test(f.getMimeType())) continue;
      try { if (f.getSharingAccess() !== DriveApp.Access.ANYONE_WITH_LINK) f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
      const caption = (f.getDescription() || f.getName().replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ')).trim();
      list.push({ id: f.getId(), caption, t: f.getDateCreated().getTime() });
    }
  } catch (e) { return []; }
  list.sort((a, b) => b.t - a.t);
  const out = list.slice(0, 24).map(x => ({ thumb: `https://drive.google.com/thumbnail?id=${x.id}&sz=w800`, full: `https://drive.google.com/thumbnail?id=${x.id}&sz=w1800`, caption: /^(img|dsc|image|photo|whatsapp image)\b|^\d+$/i.test(x.caption) ? '' : x.caption }));
  cache.put(key, JSON.stringify(out), 900);
  return out;
}

/**
 * The "Artwork by ..." gallery. Each row of the Artwork tab is one piece, shown in row order:
 * Photo (Drive link of the photo), Title, Medium, Size, Price, Status (Available, Sold or Hide).
 * Photos in the artwork Drive folder that have no row yet still show, after the listed ones,
 * with their Drive description as the caption. With an empty Artwork tab, the folder alone is used.
 */
function artworks_(folderRef) {
  const folder = gallery_(folderRef);
  const rows = readTable_(sheet_(TAB.A));
  if (!rows.length) return folder;
  const listed = {}, out = [];
  rows.forEach(r => {
    const id = driveId_(r['Photo']);
    if (!id) return;
    listed[id] = true;
    const status = String(r['Status'] || '').trim().toLowerCase();
    if (status === 'hide' || status === 'hidden') return;
    const price = status === 'sold' ? 'Sold' : price_(r['Price']);
    const caption = [r['Title'], r['Medium'], r['Size'], price].map(v => String(v || '').trim()).filter(Boolean).join(' · ');
    shareOnce_(id);
    out.push({ thumb: `https://drive.google.com/thumbnail?id=${id}&sz=w800`, full: `https://drive.google.com/thumbnail?id=${id}&sz=w1800`, caption });
  });
  folder.forEach(g => { const id = driveId_(g.thumb); if (id && !listed[id]) out.push(g); });
  return out.slice(0, 40);
}

/** "₹4,999" from 4999 or "4999"; text such as "₹3,999 for the set" is kept as written. */
function price_(v) {
  if (v === '' || v === null || v === undefined) return '';
  const s = String(v).trim();
  if (/^\d+(\.\d+)?$/.test(s)) return '₹' + Math.round(Number(s)).toString().replace(/(\d)(?=(\d\d)+\d$)/g, '$1,');
  return /^\d/.test(s) ? '₹' + s : s;
}

/** Photos must be viewable by link to show on the site; checked once every 6 hours per photo. */
function shareOnce_(id) {
  const cache = CacheService.getScriptCache(), key = 'shared-' + id;
  if (cache.get(key)) return;
  try {
    const f = DriveApp.getFileById(id);
    if (f.getSharingAccess() !== DriveApp.Access.ANYONE_WITH_LINK) f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) {}
  cache.put(key, '1', 21600);
}

/** The Makery (walk-in projects): one row per project, shown in row order. Status: Available, Sold out or Hide. */
function makery_() {
  return readTable_(sheet_(TAB.M))
    .filter(r => String(r['Project'] || '').trim() && String(r['Status'] || '').trim().toLowerCase() !== 'hide')
    .map(r => ({
      name: String(r['Project']).trim(), description: String(r['Description'] || '').trim(),
      includes: String(r['Includes'] || '').trim(),
      rate: Number(String(r['Price (₹)'] || r['Price per hour (₹)'] || '').replace(/[^\d.]/g, '')) || 0,
      mins: Number(r['Usual time (min)'] || r['Time (min)']) || 0,
      ages: String(r['Ages'] || '').trim(), photo: photoUrl_(r['Photo']),
      soldOut: String(r['Status'] || '').trim().toLowerCase() === 'sold out',
    }));
}

function photoUrl_(v) {
  const s = String(v || '').trim();
  if (!s) return '';
  const id = driveId_(s);
  if (id && /drive\.google|docs\.google/.test(s)) return `https://drive.google.com/thumbnail?id=${id}&sz=w1000`;
  return /^https:\/\//.test(s) ? s : '';
}
function driveId_(s) {
  s = String(s || '').trim(); if (!s) return '';
  const m = s.match(/\/d\/([\w-]{20,})/) || s.match(/[?&]id=([\w-]{20,})/) || s.match(/folders\/([\w-]{20,})/);
  if (m) return m[1];
  return /^[\w-]{20,}$/.test(s) ? s : '';
}

/* ============================================================== email */

function sendBookingEmail_(s, b, reminder) {
  const studio = s.name || 'Rang Pahadi Studio';
  const when = `${prettyDate_(b.w.date)} at ${prettyTime_(b.w.start)}`;
  const cal = calendarLink_(b.w, s);
  const unpaid = !reminder && b.amount > 0;
  const subject = reminder ? `Reminder: ${b.w.title} is tomorrow, ${prettyTime_(b.w.start)}` : unpaid ? `Seat reserved: ${b.w.title} (${b.id}). Please pay to confirm` : `Booking confirmed: ${b.w.title} (${b.id})`;
  const lines = [
    `Hi ${b.name},`, '',
    reminder ? `See you tomorrow at ${studio}!` : `Thank you for booking with ${studio}.`, '',
    `Workshop: ${b.w.title}`, `When: ${when} (${b.w.durationMins} min)`, `Seats: ${b.seats}`, `Booking ID: ${b.id}`,
    `Amount: ₹${b.amount}${b.discount ? ` (₹${b.discount} off with ${b.code})` : ''}`,
    s.address ? `Where: ${s.address}` : '',
    '', (unpaid && s.upi) ? `Your seat is held for ${holdHours_(s)} hours. Please pay ₹${b.amount} by UPI to ${s.upi} to confirm it, then send the 12-digit UPI transaction ID (or a screenshot) on WhatsApp${s.whatsapp ? ' to ' + s.whatsapp : ''}. Unpaid seats are released after ${holdHours_(s)} hours.` : '',
    `Add it to your calendar: ${cal}`,
    s.mapsUrl ? `Directions: ${s.mapsUrl}` : (s.address ? `Directions: https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(s.address)}` : ''),
    '', 'All materials are included. Wear clothes you don’t mind getting a little paint on.', '', `See you soon,`, studio,
  ].filter((l, i, a) => !(l === '' && a[i - 1] === ''));
  const opts = { name: studio };
  if (s.email) opts.replyTo = s.email;
  MailApp.sendEmail(b.email, subject, lines.join('\n'), opts);
}

/** Runs every morning: emails a reminder to everyone booked for tomorrow. */
function sendReminders() {
  const s = readSettings_(), tz = tz_();
  const tomorrow = Utilities.formatDate(new Date(Date.now() + 864e5), tz, 'yyyy-MM-dd');
  const ws = publicData_(false).workshops.filter(w => w.date === tomorrow && w.status !== 'cancelled');
  if (!ws.length) return;
  const sh = sheet_(TAB.B), rows = readTable_(sh), col = colOf_(sh, 'Reminder sent');
  rows.forEach((r, i) => {
    const w = ws.find(x => x.id === String(r['Workshop ID']).trim());
    const email = email_(r['Email']);
    if (!w || !email || r['Reminder sent'] || ['cancelled', 'expired'].includes(String(r['Status']).toLowerCase())) return;
    try {
      sendBookingEmail_(s, { id: r['Booking ID'], w, name: r['Name'], email, seats: Number(r['Seats']) || 1, amount: Number(r['Amount (₹)']) || 0, discount: 0 }, true);
      sh.getRange(i + 2, col).setValue(new Date());
    } catch (e) {}
  });
}

function notifyOwner_(s, subject, body) {
  if (!s.notifyEmail) return;
  try { MailApp.sendEmail(s.notifyEmail, subject, body + '\n\nOpen your Google Sheet to see all details.'); } catch (e) {}
}

function calendarLink_(w, s) {
  const d = w.date.replace(/-/g, ''), [h, m] = w.start.split(':').map(Number);
  const startM = h * 60 + m, endM = startM + (w.durationMins || 120);
  const t = x => String(Math.floor(x / 60)).padStart(2, '0') + String(x % 60).padStart(2, '0') + '00';
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE' +
    '&text=' + encodeURIComponent(`${w.title} · ${s.name || 'Rang Pahadi Studio'}`) +
    `&dates=${d}T${t(startM)}/${d}T${t(Math.min(endM, 1439))}&ctz=Asia/Kolkata` +
    '&location=' + encodeURIComponent(s.address || 'Dehradun') +
    '&details=' + encodeURIComponent('All materials included. Booked at ' + (s.siteUrl || 'our website') + '.');
}

/* ============================================================ helpers */

function sheet_(name) { return SpreadsheetApp.getActive().getSheetByName(name); }
function tz_() { return SpreadsheetApp.getActive().getSpreadsheetTimeZone() || 'Asia/Kolkata'; }

function readTable_(sh) {
  if (!sh || sh.getLastRow() < 2) return [];
  const v = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues();
  const head = v[0].map(h => String(h).trim());
  return v.slice(1).map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

function readSettings_() {
  const sh = sheet_(TAB.S), out = {};
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(([k, v]) => { if (String(k).trim()) out[String(k).trim()] = String(v).trim(); });
  return out;
}

function colOf_(sh, name) {
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(h => String(h).trim());
  const i = head.indexOf(name); if (i < 0) throw new Error('Missing column ' + name + ' in ' + sh.getName() + '. Run setup.');
  return i + 1;
}

function appendByHeader_(sh, obj) {
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(h => String(h).trim());
  sh.appendRow(head.map(h => (h in obj ? safeCell_(obj[h]) : '')));
}
/* Security: text typed on the website must never become a spreadsheet formula. A value starting with
 * = + - @ (e.g. a "name" of =IMPORTXML(...)) would run as a formula and could send Sheet data elsewhere,
 * so it is stored as plain text with a leading apostrophe. Values we already mark with ' are left as they are. */
function safeCell_(v) { return (typeof v === 'string' && /^[=+\-@\t\r]/.test(v)) ? "'" + v : v; }

/* Security: simple rate limits so a bot can't flood bookings, enquiries or emails, or guess voucher codes.
 * Counts live in the script cache and expire on their own. Returns true when the limit is passed. */
function limited_(key, max, secs) {
  try {
    const cache = CacheService.getScriptCache(), k = 'rl-' + key, n = Number(cache.get(k) || 0) + 1;
    cache.put(k, String(n), secs);
    return n > max;
  } catch (e) { return false; }
}

function fmtDate_(v, tz) {
  if (v instanceof Date) return Utilities.formatDate(v, tz, 'yyyy-MM-dd');
  const s = String(v || '').trim();
  const m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return s;
}
function fmtTime_(v, tz) {
  if (v instanceof Date) return Utilities.formatDate(v, tz, 'HH:mm');
  const s = String(v || '').trim().toUpperCase();
  const m = s.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/);
  if (!m) return s;
  let h = Number(m[1]);
  if (m[3] === 'PM' && h < 12) h += 12;
  if (m[3] === 'AM' && h === 12) h = 0;
  return String(h).padStart(2, '0') + ':' + (m[2] || '00');
}
function prettyDate_(iso) { const [y, m, d] = iso.split('-').map(Number); return Utilities.formatDate(new Date(y, m - 1, d, 12), 'Asia/Kolkata', 'EEEE, d MMMM'); }
function prettyTime_(t) { const [h, m] = t.split(':').map(Number); return ((h % 12) || 12) + (m ? ':' + String(m).padStart(2, '0') : '') + (h >= 12 ? ' PM' : ' AM'); }
function clean_(s, max) { return String(s || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }
function phone_(s) { return String(s || '').replace(/[^\d+]/g, '').slice(0, 15); }
function email_(s) { const e = String(s || '').trim().slice(0, 120); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : ''; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ========================================================== sheet UX */

function onEdit(e) {
  clearPublicCache_(); // the website shows your change on the next visit
  const sh = e.range.getSheet();
  if (sh.getName() === TAB.B && e.range.getRow() >= 2) {   // ticking Paid confirms the booking
    const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(h => String(h).trim());
    const pc = head.indexOf('Paid') + 1, sc = head.indexOf('Status') + 1;
    if (pc && sc && e.range.getColumn() <= pc && e.range.getLastColumn() >= pc)
      for (let r = e.range.getRow(); r <= e.range.getLastRow(); r++)
        if (sh.getRange(r, pc).getValue() === true && /^(awaiting payment|expired|)$/i.test(String(sh.getRange(r, sc).getValue()))) sh.getRange(r, sc).setValue('Confirmed');
    return;
  }
  if (sh.getName() !== TAB.W || e.range.getRow() < 2) return;
  for (let r = e.range.getRow(); r <= e.range.getLastRow(); r++) {
    const idCell = sh.getRange(r, 1), title = sh.getRange(r, 2).getValue();
    if (!idCell.getValue() && String(title).trim()) idCell.setValue('w' + Date.now().toString(36) + (r % 10));
  }
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Studio')
    .addItem('Set up / upgrade sheets', 'setup')
    .addItem('Send tomorrow’s reminders now', 'sendReminders')
    .addToUi();
}

/* ============================================================== setup */

/** Run once (and again after upgrading). Creates missing tabs and columns; never deletes your data. */
function setup() {
  const ss = SpreadsheetApp.getActive();
  ss.setSpreadsheetTimeZone('Asia/Kolkata');

  const w = ensure_(ss, TAB.W, HEAD.Workshops);
  if (w.getLastRow() < 2) {
    const rows = [
      ['w01', 'Aipan Art (Kumaoni folk)', 'Traditional Indian art', '2026-11-07', '11:00', 150, 12, 1200, 'per person', 'Beginner · Ages 5+', 'Learn the geru-and-rice-paste patterns of Kumaon and paint your own Aipan plate.', 'Open'],
      ['w02', 'Texture Art on Canvas', 'Mixed media & texture', '2026-11-08', '11:00', 180, 12, 1800, 'per person', 'Beginner', 'Build raised floral textures with modelling paste and palette knives on a 12×12 canvas.', 'Open'],
      ['w03', 'Acrylic Paint & Sip', 'Painting & drawing', '2026-11-08', '17:00', 150, 16, 1500, 'per person', 'No experience needed', 'A guided Mussoorie sunset painting with mocktails. Good for friends and date nights.', 'Open'],
      ['w04', "Kids' Art Club (4 Saturdays)", 'Kids', '2026-11-14', '10:00', 90, 15, 3000, 'per child / month', 'Ages 5+', 'Drawing, colour and craft every Saturday in November. Screen-free and messy.', 'Open'],
      ['w05', 'Candle Making: Scented Soy Candles', 'Candle making', '2026-11-15', '11:00', 150, 12, 1500, 'per person', 'Beginner · Ages 5+ · Children need a parent with them', 'Pour two scented soy candles in glass jars and decorate a pillar candle to take home.', 'Open'],
      ['w06', 'Block Printing on Tote', 'Handicrafts', '2026-11-21', '11:00', 150, 12, 1500, 'per person', 'All levels', 'Hand-block print a cotton tote with traditional wooden blocks and fabric colours.', 'Open'],
    ];
    w.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
  }
  w.getRange('D2:D').setNumberFormat('yyyy-mm-dd');
  w.getRange('E2:E').setNumberFormat('HH:mm');
  w.getRange('H2:H').setNumberFormat('₹#,##0');
  w.getRange('C2:C').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(CATEGORIES, true).build());
  w.getRange('L2:L').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Open', 'Full', 'Cancelled'], true).setAllowInvalid(true).build());
  w.setColumnWidth(2, 260); w.setColumnWidth(11, 380);
  note_(w, 'Photo', 'Paste a Google Drive share link (set to "Anyone with the link") or any https image link. It shows on the workshop card.');

  const b = ensure_(ss, TAB.B, HEAD.Bookings);
  b.getRange('B2:B').setNumberFormat('dd mmm yyyy, hh:mm');
  b.getRange('I2:I').setNumberFormat('₹#,##0');
  b.getRange('C2:C').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(w.getRange('A2:A'), true).build());
  b.getRange('K2:K').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Website', 'WhatsApp', 'Phone', 'Walk-in', 'Instagram', 'Party / group'], true).build());
  b.getRange('M2:M').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Awaiting payment', 'Confirmed', 'Cancelled', 'Expired'], true).setAllowInvalid(true).build());
  b.getRange('L2:L500').insertCheckboxes();

  const s = ensure_(ss, TAB.S, ['Key', 'Value', 'What it is']);
  const defaults = [
    ['name', 'Rang Pahadi Studio', 'Studio name'],
    ['tagline', NEW_TAGLINE, 'Short line under the name'],
    ['taglineHi', NEW_TAGLINE_HI, 'Tagline in Hindi (for the हिं button)'],
    ['city', 'Dehradun · Uttarakhand', 'Shown above the name'],
    ['address', '', 'Studio address (also used for the map and directions)'],
    ['hours', 'Tue–Sun, 10 AM–7 PM', 'Opening hours'],
    ['whatsapp', '', '10-digit WhatsApp number for bookings'],
    ['upi', '', 'UPI ID students pay to (used for the payment QR code)'],
    ['upiName', 'Rang Pahadi Studio', 'Name shown in the UPI app when paying'],
    ['email', '', 'Studio email shown on the site; replies to booking emails go here'],
    ['about', "Rang Pahadi Studio is a hands-on art studio in Dehradun, started by an artist who grew up with the colours of the hills. Many people say they \"can't draw\". The studio is here to prove them wrong, one afternoon at a time.\n\nWe teach the folk art of Uttarakhand and India, like Aipan, alongside painting, texture art, mixed media, candle making and block printing. Every workshop is guided step by step, all materials are included, and you take home something you made yourself.\n\nCome alone, bring friends, or bring the kids. Our studio is a calm, messy and welcoming place to slow down and make something.", 'About us story (blank line between paragraphs)'],
    ['aboutHi', '', 'Optional: About us story in Hindi'],
    ['artistName', 'Akanksha Singhal', 'Artist name'],
    ['artistRole', 'Founder & lead artist', 'Artist role'],
    ['artistBio', 'Akanksha Singhal is a Dehradun-based artist working across painting, mixed media, texture art and traditional Indian folk forms. She started Rang Pahadi Studio to share the joy of making art with anyone who walks in, from first-timers to practising artists.', 'Artist bio'],
    ['artistQuote', 'Everyone can make art. Most people just need a table, good materials and an afternoon.', 'A line in the artist’s words'],
    ['notifyEmail', '', 'Your email: get an email for every booking, voucher, review and enquiry'],
    ['galleryFolderId', '', 'Link of a Google Drive folder with workshop photos (shows as the gallery)'],
    ['mapsUrl', '', 'Optional: your Google Maps link (otherwise the address is used)'],
    ['googleReviewUrl', '', 'Optional: your Google review link (from Google Business Profile)'],
    ['voucherAmounts', '1000, 1500, 2000, 3000', 'Gift voucher amounts, separated by a comma and a space'],
    ['passPrice', '5000', 'Workshop pass: what the buyer pays (₹)'],
    ['passValue', '6000', 'Workshop pass: credit they get to spend (₹)'],
    ['siteUrl', '', 'Your website address, used in emails'],
    ['parking', '', 'Optional: parking / how to find us, shown in the FAQ'],
    ['cancelPolicy', '', 'Optional: your cancellation rule, shown in the FAQ (default: free date change up to 48 hours before)'],
    ['instagram', '', 'Your Instagram handle (e.g. rangpahadi) or profile link'],
    ['makeryHours', '', 'The Makery (walk-in making, one price per project): open hours, e.g. "Sat & Sun, 11 AM – 6 PM". Leave empty to show "Opening soon".'],
    ['makeryPlace', '', 'Optional: where the Makery runs, if not the studio address (e.g. a partner café)'],
    ['gaPropertyId', '', 'Optional, private: Google Analytics numeric Property ID (Admin → Property details), for visitor cities in the daily email'],
    ['artworkFolderId', '', 'Link of a Google Drive folder with YOUR artwork (the Gallery section). Titles, sizes and prices come from the Artwork tab; a photo with no row there uses its Drive description, e.g. "Monsoon Aipan · Acrylic on canvas · ₹4,500"'],
  ];
  const have = new Set(s.getLastRow() > 1 ? s.getRange(2, 1, s.getLastRow() - 1, 1).getValues().map(r => String(r[0]).trim()) : []);
  const add = defaults.filter(r => !have.has(r[0]));
  if (add.length) s.getRange(s.getLastRow() + 1, 1, add.length, 3).setValues(add);
  // Google Sheets turns "1000,1500" into one big number: keep the amounts as text.
  const keys = s.getRange(2, 1, s.getLastRow() - 1, 2).getValues();
  keys.forEach((r, i) => {
    if (String(r[0]).trim() !== 'voucherAmounts') return;
    const ok = String(r[1]).split(/[\s,;\/|]+/).map(Number).filter(n => n >= 100 && n <= 100000).length;
    if (!ok || typeof r[1] === 'number') s.getRange(i + 2, 2).setNumberFormat('@').setValue('1000, 1500, 2000, 3000');
  });
  s.setColumnWidth(1, 140); s.setColumnWidth(2, 520); s.setColumnWidth(3, 360);
  s.getRange('B2:B').setWrap(true);

  const v = ensure_(ss, TAB.V, HEAD.Vouchers);
  v.getRange('B2:B').setNumberFormat('dd mmm yyyy'); v.getRange('D2:F').setNumberFormat('₹#,##0');
  v.getRange('M2:M').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Awaiting payment', 'Active', 'Cancelled'], true).build());

  const c = ensure_(ss, TAB.C, HEAD.Coupons);
  if (c.getLastRow() < 2) c.getRange(2, 1, 2, 8).setValues([['EARLYBIRD', '%', 10, '', 50, 0, false, 'Example: 10% off. Tick Active to switch it on.'], ['FRIEND200', '₹', 200, '', '', 0, false, 'Example: ₹200 off for referrals']]);
  c.getRange('B2:B').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['%', '₹'], true).build());
  c.getRange('D2:D').setNumberFormat('yyyy-mm-dd');
  c.getRange('G2:G200').insertCheckboxes();

  ensure_(ss, TAB.L, HEAD.Waitlist).getRange('A2:A').setNumberFormat('dd mmm yyyy, hh:mm');
  const r = ensure_(ss, TAB.R, HEAD.Reviews); r.getRange('A2:A').setNumberFormat('dd mmm yyyy'); r.setColumnWidth(5, 420);
  const e = ensure_(ss, TAB.E, HEAD.Enquiries); e.getRange('A2:A').setNumberFormat('dd mmm yyyy, hh:mm'); e.setColumnWidth(9, 360);
  const a = ensure_(ss, TAB.A, HEAD.Artwork);
  [260, 260, 300, 130, 190, 110, 280].forEach((w, i) => a.setColumnWidth(i + 1, w));
  a.getRange('F2:F').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Available', 'Sold', 'Hide'], true).setAllowInvalid(true).build());
  note_(a, 'Photo', 'Link of the photo in Google Drive (right-click > Share > Copy link). Rows show on the website in this order.');
  note_(a, 'Price', 'e.g. 4999, or text such as ₹3,999 for the set. Leave empty to show no price.');
  note_(a, 'Status', 'Available, Sold (shows "Sold" instead of the price) or Hide (not shown).');

  const m = ensure_(ss, TAB.M, HEAD.Makery);
  if (m.getLastRow() < 2) m.getRange(2, 1, MAKERY_STARTER.length, MAKERY_STARTER[0].length).setValues(MAKERY_STARTER);
  [220, 320, 340, 120, 120, 70, 220, 100].forEach((w, i) => m.setColumnWidth(i + 1, w));
  note_(m, 'Price (₹)', 'Per person, per project, all materials included. Dropped-off children: ₹149 per extra half hour after the project (shown on the website).');
  m.getRange('H2:H').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Available', 'Sold out', 'Hide'], true).setAllowInvalid(true).build());
  note_(m, 'Project', 'One walk-in project per row, shown on the website in this order.');
  note_(m, 'Status', 'Available, Sold out (shown but not reservable) or Hide (not shown).');

  const o = ensure_(ss, TAB.O, ['Date', 'Workshop', 'Seats', 'Booked', 'Left', 'Fill', 'Booked revenue', 'Paid']);
  o.getRange('A2').setFormula('=ARRAYFORMULA(IF(Workshops!A2:A="",,Workshops!D2:D))');
  o.getRange('B2').setFormula('=ARRAYFORMULA(IF(Workshops!A2:A="",,Workshops!B2:B))');
  o.getRange('C2').setFormula('=ARRAYFORMULA(IF(Workshops!A2:A="",,Workshops!G2:G))');
  o.getRange('D2').setFormula('=ARRAYFORMULA(IF(Workshops!A2:A="",,SUMIFS(Bookings!H:H,Bookings!C:C,Workshops!A2:A,Bookings!M:M,"<>Cancelled")))');
  o.getRange('E2').setFormula('=ARRAYFORMULA(IF(Workshops!A2:A="",,C2:C-D2:D))');
  o.getRange('F2').setFormula('=ARRAYFORMULA(IF(Workshops!A2:A="",,IFERROR(D2:D/C2:C,0)))');
  o.getRange('G2').setFormula('=ARRAYFORMULA(IF(Workshops!A2:A="",,SUMIFS(Bookings!I:I,Bookings!C:C,Workshops!A2:A,Bookings!M:M,"<>Cancelled")))');
  o.getRange('H2').setFormula('=ARRAYFORMULA(IF(Workshops!A2:A="",,SUMIFS(Bookings!I:I,Bookings!C:C,Workshops!A2:A,Bookings!L:L,TRUE,Bookings!M:M,"<>Cancelled")))');
  o.getRange('A2:A').setNumberFormat('ddd d mmm'); o.getRange('F2:F').setNumberFormat('0%'); o.getRange('G2:H').setNumberFormat('₹#,##0');

  // Daily reminder emails at about 9 AM
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'sendReminders').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sendReminders').timeBased().atHour(9).everyDays(1).inTimezone('Asia/Kolkata').create();

  // Keep a ready-made copy of the website data so pages load fast (see warmCache)
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'warmCache').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('warmCache').timeBased().everyMinutes(5).create();
  clearPublicCache_(); warmCache();

  const first = ss.getSheets()[0];
  if (first.getName() === 'Sheet1' && first.getLastRow() === 0) ss.deleteSheet(first);
}

/** Creates the tab if missing; adds any missing header columns at the end. Keeps existing data. */
function ensure_(ss, name, head) {
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); }
  const lastCol = Math.max(1, sh.getLastColumn());
  const existing = sh.getLastRow() ? sh.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h).trim()) : [];
  if (!existing.filter(Boolean).length) {
    sh.getRange(1, 1, 1, head.length).setValues([head]);
  } else {
    const missing = head.filter(h => !existing.includes(h));
    if (missing.length) sh.getRange(1, existing.filter(Boolean).length + 1, 1, missing.length).setValues([missing]);
  }
  sh.getRange(1, 1, 1, sh.getLastColumn()).setFontWeight('bold').setBackground('#f6e6df');
  sh.setFrozenRows(1);
  return sh;
}
function note_(sh, header, text) { try { sh.getRange(1, colOf_(sh, header)).setNote(text); } catch (e) {} }
