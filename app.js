/* Rang Pahadi Studio website (v2). Reads workshops, gallery and reviews from the Google Sheet (via Apps Script) and sends bookings, vouchers, reviews and enquiries to it. */
(() => {
'use strict';
const CFG = window.STUDIO_CONFIG || {};
const API = String(CFG.SHEET_API_URL || '').trim();
const CACHE_KEY = 'rp-studio-cache-v2';
const CATS = ['Traditional Indian art','Painting & drawing','Mixed media & texture','Candle making','Handicrafts','Kids'];

const S = { settings:{}, workshops:[], gallery:[], artworks:[], reviews:[], makery:null, loaded:false, error:false, demo:!API, cat:'All', updated:null, lang:'en' };
try { const c = new URLSearchParams(location.search).get('cat'); if (c && CATS.includes(c)) S.cat = c; } catch {}
try { S.lang = localStorage.getItem('rp-lang') === 'hi' ? 'hi' : 'en'; } catch {}

/* ---------------------------------------------------------------- words */
const I18N = {
  en: {
    nav_workshops:'Workshops', nav_makery:'The Makery', nav_gallery:'Gallery', nav_paint:'Paint for me', nav_gift:'Gift', nav_try:'Try it yourself', nav_about:'About us', nav_faq:'FAQ', nav_visit:'Visit', lang_btn:'हिं',
    see_all:'See all workshops', all_ws:'All workshops', about_us:'About us', find_btn:'Find my workshop', parties:'Parties & groups', explore:'Explore', everything:'Everything',
    facts:['Batches of 10–16','All materials included','Take your art home'], next_ws:'Next workshop',
    seats_left:(l,t)=>`${l} of ${t} seats left`, full:'Fully booked', book:'Book a seat', waitlist:'Join waitlist', cancelled:'Cancelled',
    upcoming:'Upcoming workshops', scheduled:n=>`${n} scheduled`, not_sure:'Not sure which one to pick?',
    loading:'Loading upcoming workshops…', none_cat:'No upcoming workshops of this type. Try another one.', none:'New workshop dates are coming soon. Message us on WhatsApp to hear first.',
    make_label:'What you’ll make',
    gallery_h:'Made at Rang Pahadi', gallery_sub:'Real work by our students, straight from the studio table.',
    try_h:'Try Aipan right here', try_sub:'Draw with your finger or mouse. Every line is mirrored around the centre, the way Aipan patterns are built.',
    mirror:'Mirror', fine:'Fine line', thick:'Thick line', dots:'Dots', guide:'Guide', undo:'Undo', clear:'Clear', save:'Save image', share:'Share',
    try_cta:'Liked it? Learn real Aipan with us.',
    ch_title:'Monthly challenge: your Aipan, painted for real', ch_text:'Tap “Enter the challenge” to send your design straight to us, or post it on Instagram with #MyPahadiAipan and tag @rangpahadi.studio. Every month Akanksha hand-paints the best design on a real plate and gifts it to its creator.', ch_enter:'Enter the challenge', ch_sheet:'Kids at home? Download a free Aipan colouring sheet (PDF)',
    tx_h:'Try texture art', tx_sub:'Press and pull with the palette knife. The paste rises off the canvas and catches the light, just like the real thing.', tx_cta:'Liked it? Make a real textured canvas with us.',
    knife:'Tool', petal:'Petal', leaf:'Leaf', spread:'Spread', carve:'Carve', drybrush:'Dry brush', colour:'Colour', size:'Size', canvas:'Canvas',
    sz_s:'Small', sz_m:'Medium', sz_l:'Large', base_cream:'Cream', base_charcoal:'Charcoal', base_blush:'Blush', redo:'Redo', sample:'Try a sample', tilt:'Tilt the light',
    tip_petal:'Press at the tip, then pull towards the centre.', tip_leaf:'One smooth pull: it widens, then tapers to a point.', tip_spread:'Sweep wide strokes for the background.',
    tip_dots:'Tap or drag for raised dots.', tip_carve:'Scratch lines into paste you have laid.', tip_drybrush:'Brush lightly: colour catches only on the raised edges.',
    reviews_h:'What students say', reviews_none:'Be the first to share your experience.', write_review:'Write a review', google_review:'Review us on Google',
    gift_h:'Give the gift of art', gift_sub:'For birthdays, Diwali, Rakhi or just because.',
    voucher:'Gift voucher', voucher_d:'Choose any amount; it works for any workshop. Once you’ve paid, we email you the gift card with its code, ready to send on.',
    pass:'Workshop pass', pass_d:(p,v)=>`Pay ${p}, get ${v} to spend on any workshops. Best value for regulars.`, buy:'Buy now', from:'from',
    about_eyebrow:'About us', about_h:['A studio rooted in the ','hills',', open to everyone'],
    pillars:[['Rooted in Uttarakhand','Aipan and pahadi colours sit beside modern mixed media.'],['No experience needed','Every session starts from the basics. You leave with a finished piece.'],['Small batches','10–16 people, so the artist can guide every student.']],
    meet:'Meet the artist',
    groups_h:'Parties & groups', groups_d:'Birthdays, kitty parties, bachelorettes, school visits and team offsites. Private sessions at the studio or at your venue, from 8 people.', enquire:'Send an enquiry', ask_wa:'Ask on WhatsApp',
    visit_h:'Visit & pay', visit_d:'Book online and pay by UPI; your seat is confirmed once the payment arrives. Every material is included in the price.', studio:'Studio', hours:'Hours', email:'Email', upi:'UPI ID', directions:'Get directions',
    name:'Your name', mobile:'Mobile number', email_opt:'Email (for your confirmation and reminder)', seats:'Seats', note:'Note', note_ph:'Anything we should know? (optional)',
    code:'Gift voucher or coupon code', apply:'Apply', subtotal:'Subtotal', discount:'Discount', total:'Total (materials included)', confirm:'Confirm booking', booking:'Booking…',
    close:'Close', cancel:'Cancel', send_wa:'Send on WhatsApp', copy:'Copy', copied:'Copied',
    received:'Booking received', see_you:'See you at the studio!', booking_id:'Booking ID', to_pay:'Amount to pay', scan_pay:'Scan with any UPI app to pay', open_upi:'Pay with UPI app',
    add_cal:'Add to Google Calendar', send_ss:'Send payment screenshot', email_sent:'A confirmation is on its way to your email.', screenshot:'Take a screenshot of this for your records.', done:'Done', nothing_to_pay:'Nothing to pay: your code covers it.',
    err_name:'Please add your name.', err_phone:'Please add a 10-digit mobile number so the studio can reach you.', err_generic:'That didn’t go through. Check your connection and try again, or send it on WhatsApp.',
  },
  hi: {
    nav_workshops:'कार्यशालाएँ', nav_makery:'द मेकरी', nav_gallery:'गैलरी', nav_paint:'मेरे लिए पेंट', nav_gift:'उपहार', nav_try:'ख़ुद आज़माइए', nav_about:'हमारे बारे में', nav_faq:'सवाल', nav_visit:'पता', lang_btn:'EN',
    see_all:'सभी कार्यशालाएँ देखें', all_ws:'सभी कार्यशालाएँ', about_us:'हमारे बारे में', find_btn:'मेरी कार्यशाला खोजें', parties:'पार्टी और ग्रुप', explore:'देखें', everything:'सब',
    facts:['10–16 लोगों के बैच','सारी सामग्री शामिल','अपनी कला घर ले जाएँ'], next_ws:'अगली कार्यशाला',
    seats_left:(l,t)=>`${t} में से ${l} सीटें बाकी`, full:'सभी सीटें भर गईं', book:'सीट बुक करें', waitlist:'प्रतीक्षा सूची में जुड़ें', cancelled:'रद्द',
    upcoming:'आने वाली कार्यशालाएँ', scheduled:n=>`${n} कार्यशालाएँ`, not_sure:'तय नहीं कर पा रहे?',
    loading:'कार्यशालाएँ आ रही हैं…', none_cat:'इस तरह की कोई कार्यशाला अभी नहीं है। दूसरी देखें।', none:'नई तारीखें जल्द आएँगी। सबसे पहले जानने के लिए WhatsApp करें।',
    make_label:'आप क्या बनाएँगे',
    gallery_h:'रंग पहाड़ी में बना', gallery_sub:'हमारे विद्यार्थियों का असली काम, सीधे स्टूडियो की मेज़ से।',
    try_h:'यहीं ऐपण बनाकर देखिए', try_sub:'उँगली या माउस से बनाइए। हर रेखा बीच से चारों ओर दोहराई जाती है, जैसे ऐपण बनता है।',
    mirror:'दर्पण', fine:'पतली रेखा', thick:'मोटी रेखा', dots:'बिंदु', guide:'गाइड', undo:'वापस', clear:'साफ़ करें', save:'तस्वीर सेव करें', share:'शेयर करें',
    try_cta:'पसंद आया? हमारे साथ असली ऐपण सीखिए।',
    ch_title:'मासिक चैलेंज: आपका ऐपण, असली प्लेट पर', ch_enter:'चैलेंज में भेजें', ch_text:'“चैलेंज में भेजें” दबाकर अपना डिज़ाइन सीधे हमें भेजें, या Instagram पर #MyPahadiAipan के साथ पोस्ट करें और @rangpahadi.studio को टैग करें। हर महीने आकांक्षा सबसे अच्छे डिज़ाइन को असली प्लेट पर हाथ से पेंट करके उसके बनाने वाले को तोहफ़े में देती हैं।', ch_sheet:'घर पर बच्चे हैं? मुफ़्त ऐपण कलरिंग शीट डाउनलोड करें (PDF)',
    tx_h:'टेक्सचर आर्ट आज़माइए', tx_sub:'पैलेट नाइफ़ से दबाइए और खींचिए। पेस्ट कैनवास से उभरता है और रोशनी पकड़ता है, बिल्कुल असली की तरह।', tx_cta:'पसंद आया? हमारे साथ असली टेक्सचर कैनवास बनाइए।',
    knife:'औज़ार', petal:'पंखुड़ी', leaf:'पत्ती', spread:'फैलाएँ', carve:'खुरचें', drybrush:'सूखा ब्रश', colour:'रंग', size:'आकार', canvas:'कैनवास',
    sz_s:'छोटा', sz_m:'मध्यम', sz_l:'बड़ा', base_cream:'क्रीम', base_charcoal:'काला', base_blush:'गुलाबी', redo:'फिर करें', sample:'नमूना देखिए', tilt:'रोशनी घुमाइए',
    tip_petal:'सिरे पर दबाइए, फिर बीच की ओर खींचिए।', tip_leaf:'एक बार में खींचिए: पत्ती चौड़ी होकर नुकीली हो जाती है।', tip_spread:'पृष्ठभूमि के लिए चौड़े स्ट्रोक फैलाइए।',
    tip_dots:'उभरे बिंदुओं के लिए टैप या ड्रैग कीजिए।', tip_carve:'लगाए हुए पेस्ट में रेखाएँ खुरचिए।', tip_drybrush:'हल्के हाथ से चलाइए: रंग सिर्फ़ उभरे किनारों पर लगता है।',
    reviews_h:'विद्यार्थी क्या कहते हैं', reviews_none:'अपना अनुभव साझा करने वाले पहले व्यक्ति बनिए।', write_review:'समीक्षा लिखें', google_review:'Google पर समीक्षा दें',
    gift_h:'कला का उपहार दीजिए', gift_sub:'जन्मदिन, दिवाली, राखी या बस यूँ ही।',
    voucher:'गिफ़्ट वाउचर', voucher_d:'कोई भी राशि चुनिए, किसी भी कार्यशाला में काम आएगी। भुगतान के बाद हम कोड वाला गिफ़्ट कार्ड ईमेल कर देते हैं, आगे भेजने के लिए तैयार।',
    pass:'वर्कशॉप पास', pass_d:(p,v)=>`${p} दीजिए, ${v} की कार्यशालाएँ कीजिए। नियमित आने वालों के लिए सबसे अच्छा।`, buy:'अभी खरीदें', from:'शुरू',
    about_eyebrow:'हमारे बारे में', about_h:['पहाड़ों की ','गोद',' में, सबके लिए खुला स्टूडियो'],
    pillars:[['उत्तराखंड से जुड़ा','ऐपण और पहाड़ी रंग, आधुनिक मिक्स्ड मीडिया के साथ।'],['अनुभव ज़रूरी नहीं','हर सत्र शुरुआत से। आप पूरी कलाकृति लेकर जाते हैं।'],['छोटे बैच','10–16 लोग, ताकि कलाकार हर किसी को सिखा सके।']],
    meet:'कलाकार से मिलिए',
    groups_h:'पार्टी और ग्रुप', groups_d:'जन्मदिन, किटी पार्टी, स्कूल विज़िट और ऑफ़िस टीम। स्टूडियो में या आपकी जगह पर, 8 लोगों से।', enquire:'पूछताछ भेजें', ask_wa:'WhatsApp पर पूछें',
    visit_h:'पता और भुगतान', visit_d:'ऑनलाइन बुक करें और UPI से भुगतान करें; भुगतान मिलते ही सीट पक्की। सारी सामग्री कीमत में शामिल है।', studio:'स्टूडियो', hours:'समय', email:'ईमेल', upi:'UPI ID', directions:'रास्ता देखें',
    name:'आपका नाम', mobile:'मोबाइल नंबर', email_opt:'ईमेल (पुष्टि और याद दिलाने के लिए)', seats:'सीटें', note:'नोट', note_ph:'कुछ बताना चाहें? (वैकल्पिक)',
    code:'गिफ़्ट वाउचर या कूपन कोड', apply:'लगाएँ', subtotal:'कुल', discount:'छूट', total:'कुल राशि (सामग्री शामिल)', confirm:'बुकिंग पक्की करें', booking:'बुक हो रहा है…',
    close:'बंद करें', cancel:'रद्द करें', send_wa:'WhatsApp पर भेजें', copy:'कॉपी', copied:'कॉपी हो गया',
    received:'बुकिंग मिल गई', see_you:'स्टूडियो में मिलते हैं!', booking_id:'बुकिंग ID', to_pay:'भुगतान राशि', scan_pay:'किसी भी UPI ऐप से स्कैन करके भुगतान करें', open_upi:'UPI ऐप से भुगतान करें',
    add_cal:'Google Calendar में जोड़ें', send_ss:'भुगतान का स्क्रीनशॉट भेजें', email_sent:'पुष्टि आपके ईमेल पर आ रही है।', screenshot:'इसका स्क्रीनशॉट रख लें।', done:'ठीक है', nothing_to_pay:'कुछ भुगतान नहीं करना: आपका कोड पूरा कवर करता है।',
    err_name:'कृपया अपना नाम लिखें।', err_phone:'कृपया 10 अंकों का मोबाइल नंबर लिखें।', err_generic:'भेजा नहीं जा सका। कनेक्शन देखकर फिर कोशिश करें या WhatsApp पर भेजें।',
  }
};
const t = (k, ...a) => { const v = (I18N[S.lang] && I18N[S.lang][k] !== undefined) ? I18N[S.lang][k] : I18N.en[k]; return typeof v === 'function' ? v(...a) : v; };
const CAT_HI = {'Traditional Indian art':'पारंपरिक भारतीय कला','Painting & drawing':'चित्रकला','Mixed media & texture':'मिक्स्ड मीडिया और टेक्सचर','Candle making':'मोमबत्ती बनाना','Handicrafts':'हस्तशिल्प','Kids':'बच्चे'};
const catName = c => S.lang === 'hi' ? (CAT_HI[c] || c) : c;
const wTitle = w => (S.lang === 'hi' && w.titleHi) ? w.titleHi : w.title;
const wDesc = w => (S.lang === 'hi' && w.descriptionHi) ? w.descriptionHi : w.description;
/* A Christmas-style offer: put "was ₹1,800" in the Sheet's Price label (e.g. "per person · was ₹1,800") and the card
 * shows the old price struck through before the new one. */
// Price label "per person · was ₹1,800 · Inauguration discount" → unit, old price, offer name
const wOffer = w => { const m = String(w.unit||'').match(/^(.*?)\s*[·,|-]?\s*\bwas\s*₹?\s*([\d,]+)\s*(?:[·,|-]\s*(.+))?$/i);
  if (!m) return { unit: String(w.unit||'').trim(), was: 0, name: '' };
  const n = Number(m[2].replace(/,/g,'')); return { unit: m[1].trim(), was: n > (w.price||0) ? n : 0, name: (m[3]||'').trim() }; };
const hiLevel = s => String(s||'').replace(/no experience needed/i,'अनुभव ज़रूरी नहीं').replace(/all levels/i,'सभी के लिए').replace(/beginner/i,'शुरुआती')
  .replace(/\bages\s*/i,'उम्र ').replace(/children need a parent with them/i,'बच्चों के साथ माता-पिता ज़रूरी').replace(/with a parent/i,'माता-पिता के साथ');
const wLevel = w => S.lang==='hi' ? hiLevel(w.level) : w.level;
const OFFER_HI = {'inauguration discount':'उद्घाटन छूट','inauguration offer':'उद्घाटन ऑफ़र','christmas offer':'क्रिसमस ऑफ़र','launch offer':'लॉन्च ऑफ़र','introductory offer':'शुरुआती ऑफ़र','introductory price':'शुरुआती दाम'};
const wUnit = w => { const u = wOffer(w).unit;
  if (S.lang === 'hi' && (!u || /^per (person|child)\b/i.test(u))) return 'प्रति व्यक्ति' + u.replace(/^per (person|child)/i,'').replace(/\/\s*month/i,'/ माह').replace(/\/\s*(\d+) days?/i,'/ $1 दिन');
  return u || 'per person'; };
const wPrice = w => { const {was, name} = wOffer(w), hi = S.lang==='hi', pc = was ? Math.round((1-w.price/was)*100) : 0;
  const nm = name ? (hi ? (OFFER_HI[name.toLowerCase()] || name) : name) : '';
  return [was ? el('s',{class:'was','aria-label':(hi?'पहले ':'was ')+inr(was)}, inr(was)) : null, was ? ' ' : null, inr(w.price), ' ', el('small',null, wUnit(w)),
    was ? el('span',{class:'offer'}, (nm ? nm + ' · ' : '') + (hi ? `${pc}% कम` : `${pc}% off`)) : null, wIncl(w)].filter(Boolean); };
const wIncl = w => { const kid = w.category === 'Kids', hi = S.lang==='hi';
  return el('span',{class:'incl'}, hi ? 'फ़ीस में सारी सामग्री शामिल · अपनी बनाई चीज़ घर ले जाइए'
                                       : (kid ? 'Fee includes all materials · your child takes home what they make' : 'Fee includes all materials · you take home what you make')); };

/* ------------------------------------------------------------ sample data */
function sampleData(){
  const base = new Date(); base.setHours(0,0,0,0);
  const day = n => { const d = new Date(base); d.setDate(d.getDate()+n); return iso(d); };
  const w = (id,title,category,n,start,durationMins,seats,price,unit,level,description,booked) => ({id,title,category,date:day(n),start,durationMins,seats,price,unit,level,description,status:'open',booked,photo:''});
  return {
    settings:{ name:'Rang Pahadi Studio', city:'Dehradun · Uttarakhand', hours:'Tue–Sun, 10 AM–7 PM', whatsapp:CFG.WHATSAPP||'', voucherAmounts:'1000,1500,2000,3000', passPrice:'5000', passValue:'6000', upiName:'Rang Pahadi Studio',
      tagline:"Hands-on art workshops and art classes in Dehradun: Aipan, painting, texture art, candle making, block printing and kids' classes. All materials included.",
      taglineHi:'दून घाटी में हाथों से कला सीखिए: ऐपण, पेंटिंग, टेक्सचर आर्ट, मोमबत्ती बनाना, ठप्पा छपाई और बच्चों की कक्षाएँ। सारी सामग्री शामिल।',
      about:"Rang Pahadi Studio is a hands-on art studio in Dehradun, started by an artist who grew up with the colours of the hills. Many people say they \"can't paint\". The studio is here to prove them wrong, one afternoon at a time.\n\nWe teach the folk art of Uttarakhand and India, like Aipan, alongside painting, texture art, mixed media, candle making and block printing. Every workshop is guided step by step, all materials are included, and you take home something you made yourself.",
      artistName:'Akanksha Singhal', artistRole:'Founder & lead artist',
      artistBio:'Akanksha Singhal is a Dehradun-based artist working across painting, mixed media, texture art and traditional Indian folk forms. She started Rang Pahadi Studio to share the joy of making art with anyone who walks in, from first-timers to practising artists.',
      artistQuote:'Everyone can make art. Most people just need a table, good materials and an afternoon.' },
    workshops:[
      w('s1','Aipan Art (Kumaoni folk)','Traditional Indian art',5,'11:00',150,12,1200,'per person','Beginner · Ages 5+','Learn the geru-and-rice-paste patterns of Kumaon and paint your own Aipan plate.',4),
      w('s2','Texture Art on Canvas','Mixed media & texture',6,'11:00',180,12,1800,'per person','Beginner','Build raised floral textures with modelling paste and palette knives on a 12×12 canvas.',9),
      w('s3','Acrylic Paint & Sip','Painting & drawing',6,'17:00',150,16,1500,'per person','No experience needed','A guided Mussoorie sunset painting with mocktails. Good for friends and date nights.',6),
      w('s4',"Kids' Art Club (4 Saturdays)",'Kids',12,'10:00',90,15,2500,'per child / month','Ages 5+','Drawing, colour and craft every Saturday. Screen-free and messy.',3),
      w('s5','Candle Making: Scented Soy Candles','Candle making',13,'11:00',150,12,1500,'per person','Beginner · Ages 5+ · Children need a parent with them','Pour two scented soy candles in glass jars and decorate a pillar candle to take home.',10),
      w('s6','Block Printing on Tote','Handicrafts',19,'11:00',150,12,1500,'per person','All levels','Hand-block print a cotton tote with traditional wooden blocks and fabric colours.',2),
    ], gallery:[], reviews:[]
  };
}

/* ---------------------------------------------------------------- helpers */
function el(tag, attrs, ...kids){
  const n = document.createElement(tag);
  if (attrs) for (const [k,v] of Object.entries(attrs)){
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'html') n.innerHTML = v;
    else if ((k === 'href' || k === 'src') && /^\s*(javascript|vbscript|data:text)/i.test(String(v))) continue;   // security: a link from the Sheet can never run code
    else n.setAttribute(k, v === true ? (k.startsWith('aria-') ? 'true' : '') : v);
  }
  for (const k of kids.flat()){ if (k == null || k === false) continue; n.append(k.nodeType ? k : document.createTextNode(String(k))); }
  return n;
}
const iso = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const inr = n => '₹' + Number(n||0).toLocaleString('en-IN');
const todayISO = () => iso(new Date());
const parseD = s => { const [y,m,d] = (s||'').split('-').map(Number); return new Date(y,(m||1)-1,d||1); };
const loc = () => S.lang === 'hi' ? 'hi-IN' : 'en-IN';
const fmtDay = s => parseD(s).toLocaleDateString(loc(),{weekday:'short',day:'numeric',month:'short'});
const fmtMonth = s => parseD(s).toLocaleDateString(loc(),{month:'short'});
const fmtTime = tm => { if(!tm) return ''; const [h,m] = tm.split(':').map(Number); return ((h%12)||12)+(m?':'+String(m).padStart(2,'0'):'')+' '+(h>=12?'PM':'AM'); };
const fmtDur = mins => { mins=Number(mins)||0; const h=Math.floor(mins/60), m=mins%60; return (h?h+' h':'')+(m?(h?' ':'')+m+' min':''); };
const digits = s => String(s||'').replace(/\D/g,'');
const studioName = () => S.settings.name || 'Rang Pahadi Studio';
function toast(msg){ const x = el('div',{class:'toast',role:'status'},msg); document.body.append(x); setTimeout(()=>x.remove(),2600); }
async function copyText(text, btn){
  try { await navigator.clipboard.writeText(text); toast(t('copied')); }
  catch { const r = document.createRange(); r.selectNodeContents(btn.previousSibling || btn); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
}
/* Exact pin from config.js MAP_COORDS ("lat, lng"); '' if missing or not valid numbers. */
function mapCoords(){
  const m = String(CFG.MAP_COORDS || '').match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
  if (!m) return '';
  const lat = +m[1], lng = +m[2];
  return (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) ? lat + ',' + lng : '';
}
/* If the logo fails to load once (a dropped request), try again a second later instead of showing alt text. */
function logoRetry(){ const i = this; if (i.dataset.retried) return; i.dataset.retried = '1'; setTimeout(() => { i.src = 'logo-512.png?r=' + Date.now(); }, 1000); }
function waNumber(){ const n = digits(S.settings.whatsapp || CFG.WHATSAPP); if(!n) return ''; return n.length===10 ? '91'+n : n; }
function waLink(text){ const n = waNumber(); return n ? 'https://wa.me/'+n+'?text='+encodeURIComponent(text) : null; }
/* A workshop shows as fully booked when its Status in the Sheet is "Full" (status 'full' from Code.gs),
 * or while its ID is in FORCE_FULL (used until the new Code.gs is deployed). */
const FORCE_FULL = [];   // normally empty: use Status = Full in the Workshops tab
const isFull = w => w.status === 'full' || FORCE_FULL.includes(w.id);
const seatsLeft = w => isFull(w) ? 0 : Math.max(0, (Number(w.seats)||0) - (Number(w.booked)||0));
const upcoming = () => S.workshops.filter(w => w.date >= todayISO()).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
const voucherList = () => { const a = String(S.settings.voucherAmounts||'').split(/[\s,;\/|]+/).map(Number).filter(n => n >= 100 && n <= 100000); return a.length ? a : [1000,1500,2000,3000]; };
const siteUrl = () => S.settings.siteUrl || (location.origin + location.pathname);
function copyChip(text){
  const b = el('button',{type:'button',class:'btn btn-ghost btn-sm',onclick:e=>copyText(text,e.currentTarget)},t('copy'));
  return el('span',{class:'copy'}, el('span',null,text), b);
}
function track(name, params){ try { if (analyticsOK() && typeof window.gtag === 'function') window.gtag('event', name, params || {}); } catch {} }
/* Google Analytics runs only if the visitor agrees (India's DPDP Act: consent before processing). The choice is
 * remembered on this device and can be changed from "Privacy choices" in the footer. */
const GA_ID = 'G-6FSL5QQVD8';
function analyticsChoice(){ try { return localStorage.getItem('rp-analytics') || ''; } catch { return ''; } }
function analyticsOK(){ return analyticsChoice() === 'yes'; }
function loadGA(){ if (window.__gaLoaded) return; window.__gaLoaded = true;
  window.dataLayer = window.dataLayer || []; window.gtag = window.gtag || function(){ dataLayer.push(arguments); };
  const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID; document.head.appendChild(s);
  gtag('js', new Date()); gtag('config', GA_ID); }
function consentBanner(force){
  const prev = document.getElementById('rp-consent'); if (prev) prev.remove();
  if (!force && analyticsChoice()) return;
  const hi = S.lang==='hi', set = v => { try { localStorage.setItem('rp-analytics', v); } catch {} box.remove(); ping(v === 'yes' ? 'cookieyes' : 'cookieno'); if (v === 'yes') loadGA(); else if (window.__gaLoaded) location.reload(); };
  const box = el('div',{id:'rp-consent',role:'dialog','aria-label':hi?'गोपनीयता विकल्प':'Privacy choices'},
    el('p',null, hi ? 'हम Google Analytics (कुकीज़) से यह समझना चाहते हैं कि लोग वेबसाइट कैसे इस्तेमाल करते हैं। कोई विज्ञापन नहीं, कोई डेटा बिक्री नहीं। ' : 'May we use Google Analytics (cookies) to understand how people use this website? No ads, and we never sell data. ',
      el('a',{href:'privacy.html'}, hi?'गोपनीयता नीति':'Privacy policy')),
    el('div',{class:'rp-consent-btns'},
      el('button',{type:'button',class:'btn btn-ghost btn-sm',onclick:()=>set('no')}, hi?'नहीं, धन्यवाद':'No thanks'),
      el('button',{type:'button',class:'btn btn-primary btn-sm',onclick:()=>set('yes')}, hi?'ठीक है':'Allow')));
  document.body.append(box);
}
if (analyticsOK()) loadGA();
const TRACK_NAMES = {book:'booking', waitlist:'waitlist_join', voucher:'voucher_order', review:'review_sent', enquiry:'group_enquiry', commission:'custom_art_request'};
/* Anonymous counts for the owner's daily summary email: one visit per browser session, and the first time
 * someone draws in the Aipan or texture tool. No personal data. Only on the real site, and never for the
 * owner (open rangpahadistudio.in/?me=1 once on your own phones and laptop to stop counting yourself). */
function ping(kind){
  try { if (new URLSearchParams(location.search).has('me')) localStorage.setItem('rp-owner', '1'); if (localStorage.getItem('rp-owner')) return; } catch {}
  if (navigator.webdriver) return;   // automated test browsers and bots don't count
  if (!API || !/(^|\.)rangpahadistudio\.(in|com)$/.test(location.hostname)) return;
  try { const k = 'rp-ping-' + kind; if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch {}
  if (kind !== 'visit' && kind.indexOf('cookie') !== 0) track('try_' + kind, {});   // Google Analytics too, once per session
  try { fetch(API, {method:'POST', mode:'no-cors', keepalive:true, headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify({action:'ping', kind})}); } catch {}
}
/* Junk check for free-text comments (same rules in Code.gs). Returns '' if the text looks real, else 'link' or 'junk'.
 * Catches links, keyboard mashing (asdfgh, qwerty), one repeated letter (aaaa), mostly numbers or symbols, and very long
 * unbroken strings. Hindi and Hinglish pass. */
function junkText(t){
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
/* Website feedback: a thumbs up/down strip above the footer, with an optional comment. Goes to the Sheet's Feedback tab. */
function feedbackStrip(){
  if (!API) return null;
  const hi = S.lang==='hi';
  const box = el('section',{class:'fb-strip',id:'feedback','aria-label':hi?'वेबसाइट पर राय':'Website feedback'});
  let score = -1;
  const comment = el('textarea',{rows:3,maxlength:600,'aria-label':hi?'आपकी राय':'Your comments',placeholder:hi?'अपनी राय लिखिए: क्या अच्छा लगा, या हम क्या सुधारें?':'Write your comments: what you liked, or what we should improve'});
  const name = el('input',{autocomplete:'name',maxlength:60,placeholder:hi?'नाम (ज़रूरी नहीं)':'Name (optional)'});
  const phone = el('input',{inputmode:'tel',autocomplete:'tel',maxlength:15,placeholder:hi?'मोबाइल, अगर जवाब चाहिए (ज़रूरी नहीं)':'Mobile, if you’d like a reply (optional)'});
  const err = el('div',{class:'err',role:'alert'}), hp = honeypot();
  const send = el('button',{type:'submit',class:'btn btn-primary fb-send'}, hi?'राय भेजें →':'Send feedback →');
  const mood = el('p',{class:'fb-mood','aria-live':'polite',hidden:true});
  const nums = Array.from({length:11}, (_, n) => el('button',{type:'button',class:'fb-num '+(n<=6?'det':n<=8?'pas':'pro'),'aria-pressed':'false',
    'aria-label':(hi?'अंक ':'Score ')+n,onclick:()=>pick(n)}, String(n)));
  const more = el('form',{class:'fb-more',novalidate:true,onsubmit:async e => { e.preventDefault(); err.textContent='';
      if (score < 0) { err.textContent = hi?'पहले ऊपर 0 से 10 में से एक अंक चुनिए।':'Please pick a number from 0 to 10 above first.'; return; }
      const jc = junkText(comment.value), jn = name.value.trim() && (junkText(name.value) || !/^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u.test(name.value.trim()));
      if (jc === 'link') { err.textContent = hi?'कृपया लिंक न डालें, बस कुछ शब्द लिखिए।':'Please leave out links and just write a few words.'; return; }
      if (jc) { err.textContent = hi?'यह असली राय जैसी नहीं लगती। कुछ शब्द लिखिए या खाली छोड़ दीजिए।':'That doesn’t look like a real comment. Please write a few words, or leave it empty.'; return; }
      if (jn) { err.textContent = hi?'कृपया अपना असली नाम लिखिए, या खाली छोड़ दीजिए।':'Please enter your real name, or leave it empty.'; return; }
      const ph = phone.value.replace(/\D/g,'');
      if (ph && ph.length < 10) { err.textContent = hi?'10 अंकों का मोबाइल नंबर लिखिए, या खाली छोड़ दीजिए।':'Please enter a 10-digit mobile number, or leave it empty.'; return; }
      send.disabled = true;
      try {
        const out = await api('feedback', {score, comment: comment.value.trim(), name: name.value.trim(), phone: phone.value.trim(), website: hp.value});
        if (!out || !out.ok) throw new Error((out && out.message) || '');
        box.replaceChildren(el('div',{class:'fb-thanks'}, el('span',{class:'fb-thanks-ic','aria-hidden':'true'},'🙏'), el('h3',null, hi?'धन्यवाद!':'Thank you!'), el('p',null, hi?'आपकी राय हम तक पहुँच गई। इससे हमें बेहतर बनने में मदद मिलती है।':'Your feedback has reached us. It helps us get better.')));
      } catch (x) { send.disabled = false; err.textContent = (x && x.message) || (hi?'अभी भेज नहीं पाए। कृपया थोड़ी देर बाद फिर कोशिश करें।':'Couldn’t send just now. Please try again in a moment.'); }
    }},
    comment, el('div',{class:'fb-row'}, name, phone), hp,
    el('p',{class:'privacy-note'}, hi?'हम यह सिर्फ़ अपनी कार्यशालाएँ और वेबसाइट बेहतर बनाने के लिए इस्तेमाल करते हैं। ':'We use this only to improve our workshops and website. ', el('a',{href:'privacy.html'}, hi?'गोपनीयता नीति':'Privacy policy')),
    err, el('div',{class:'fb-actions'}, send));
  function pick(n){
    score = n; nums.forEach((b, i) => b.setAttribute('aria-pressed', String(i === n)));
    comment.placeholder = n <= 6 ? (hi?'हम क्या सुधारें? (ज़रूरी नहीं)':'What should we improve? (optional)')
      : n <= 8 ? (hi?'10 देने के लिए हम क्या बेहतर करें? (ज़रूरी नहीं)':'What would make it a 10? (optional)')
      : (hi?'सबसे अच्छा क्या लगा? (ज़रूरी नहीं)':'What did you like most? (optional)');
    err.textContent = '';
    const m = n <= 6 ? ['😔', hi?'यह सुनकर अफ़सोस हुआ। बताइए हम क्या सुधारें।':'Sorry to hear that. Tell us what to improve.', 'det']
      : n <= 8 ? ['🙂', hi?'धन्यवाद! 10 तक पहुँचने के लिए क्या चाहिए?':'Thank you! What would make it a 10?', 'pas']
      : ['😍', hi?'बहुत बढ़िया! सबसे अच्छा क्या लगा?':'Wonderful! What did you like most?', 'pro'];
    mood.hidden = false; mood.className = 'fb-mood ' + m[2]; mood.replaceChildren(el('span',{class:'fb-mood-ic','aria-hidden':'true'}, m[0]), m[1]);
  }
  box.append(el('div',{class:'fb-ask'},
    el('p',{class:'fb-eyebrow'}, hi?'आपकी राय':'Your say'),
    el('h3',{class:'fb-q'}, hi?'आप Rang Pahadi Studio को किसी दोस्त या परिवार वाले को सुझाने की कितनी संभावना रखते हैं?':'How likely are you to recommend Rang Pahadi Studio to a friend or family member?'),
    el('p',{class:'fb-sub'}, hi?'बस 10 सेकंड। टिप्पणी लिखना ज़रूरी नहीं।':'Takes 10 seconds. Comments are optional.'),
    el('div',{class:'fb-scale',role:'group','aria-label':hi?'0 से 10 तक':'0 to 10'}, nums),
    el('div',{class:'fb-meter','aria-hidden':'true'}),
    el('div',{class:'fb-ends'}, el('span',null, hi?'😞 बिल्कुल नहीं':'😞 Not at all likely'), el('span',null, hi?'ज़रूर 😍':'Extremely likely 😍')),
    mood), more);
  return box;
}
async function api(action, data){
  const res = await fetch(API, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify({action, ...data})});
  const out = await res.json();
  // The server answers the spam trap with a fake success (id RP-OK, no real code). If a real visitor ever lands
  // there, show an error instead of a ₹0 voucher or a fake booking.
  if (out && out.ok && out.id === 'RP-OK') return { ok: false, error: 'trap', message: S.lang==='hi' ? 'माफ़ कीजिए, यह भेजा नहीं जा सका। कृपया पेज दोबारा खोलकर फिर कोशिश करें, या हमें WhatsApp करें।' : 'Sorry, that didn’t go through. Please reload the page and try again, or message us on WhatsApp.' };
  if (out && out.ok && TRACK_NAMES[action]) track(TRACK_NAMES[action], action === 'book' ? {value: Number(out.amount)||0, currency:'INR'} : {});
  return out;
}
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
  const h = a.getAttribute('href') || '';
  if (/wa\.me|whatsapp/i.test(h)) track('whatsapp_click', {where: a.id === 'waFloat' ? 'floating_button' : 'page'});
  else if (/^upi:/i.test(h)) track('upi_open');
  else if (/instagram\.com/i.test(h)) track('instagram_click');
  else if (/maps\.google|google\.com\/maps/i.test(h)) track('directions_click');
}, true);
function upiLink(amount, note){
  const pa = (S.settings.upi||'').trim(); if (!pa) return null;
  return `upi://pay?pa=${encodeURIComponent(pa)}&pn=${encodeURIComponent(S.settings.upiName || studioName())}` + (amount ? `&am=${Number(amount).toFixed(2)}` : '') + `&cu=INR&tn=${encodeURIComponent(note)}`;
}
function qrSvg(text, size){
  if (typeof window.qrcode !== 'function') return null;
  const q = window.qrcode(0, 'M'); q.addData(text); q.make();
  const box = el('div',{class:'qr-box',html:q.createSvgTag({cellSize:4, margin:2, scalable:true})});
  box.style.width = box.style.height = size + 'px';
  return box;
}
function calLink(w){
  const d = w.date.replace(/-/g,''), [h,m] = w.start.split(':').map(Number);
  const s = h*60+m, e = Math.min(s + (w.durationMins||120), 1439);
  const f = x => String(Math.floor(x/60)).padStart(2,'0') + String(x%60).padStart(2,'0') + '00';
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(`${w.title} · ${studioName()}`) +
    `&dates=${d}T${f(s)}/${d}T${f(e)}&ctz=Asia/Kolkata&location=` + encodeURIComponent(S.settings.address || 'Dehradun') +
    '&details=' + encodeURIComponent('All materials included. ' + siteUrl());
}
const isPhone = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

/* ---------------------------------------------------- themes & motifs */
const HERO_FIRST_BAND = '#4e3a63';   // first-ever visit, before workshops load: same as the placeholder in index.html
const THEMES = {
  'Traditional Indian art': {band:'#9b3a22', motif:'aipan',   sub:'folk art of Kumaon and beyond',      subHi:'कुमाऊँ और देश की लोक कला', deva:'लोक कला'},
  'Painting & drawing':     {band:'#2b4a7a', motif:'brush',   sub:'paint the light of the Doon valley',  subHi:'दून घाटी की रोशनी रंगिए', deva:'चित्रकला'},
  'Mixed media & texture':  {band:'#86561a', motif:'texture', sub:'layers, textures and found things',   subHi:'परतें, बनावट और नए प्रयोग', deva:'मिश्रित कला'},
  'Candle making':          {band:'#4e3a63', motif:'flame',   sub:'wax, scent and a warm glow',          subHi:'मोम, खुशबू और गर्म रोशनी', deva:'मोमबत्ती'},
  'Handicrafts':            {band:'#2c5a50', motif:'block',   sub:'block prints, knots and bamboo',      subHi:'ठप्पा छपाई, गाँठें और बाँस', deva:'हस्तशिल्प'},
  'Kids':                   {band:'#8a2d60', motif:'kids',    sub:'messy, bright and screen-free',       subHi:'रंग-बिरंगा, मज़ेदार, स्क्रीन से दूर', deva:'बच्चों की कला'},
  default:                  {band:'#9b3a22', motif:'aipan',   sub:'art workshops from the hills',        subHi:'पहाड़ों से कला कार्यशालाएँ', deva:'रंग पहाड़ी'},
};
const wrapSVG = inner => `<svg viewBox="0 0 600 600" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="mclip"><circle cx="300" cy="300" r="290"/></clipPath></defs><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>`;
const MOTIFS = {
  aipan(){
    const C = 300, T = Math.PI*2; let s = '';
    const pt = (r,a) => [(C+r*Math.cos(a)).toFixed(1), (C+r*Math.sin(a)).toFixed(1)];
    const dots = (r,n,size) => { for (let i=0;i<n;i++){ const [x,y]=pt(r,i/n*T); s+=`<circle cx="${x}" cy="${y}" r="${size}" fill="currentColor" stroke="none"/>`; } };
    [36,64,148,196,268,292].forEach(r => s += `<circle cx="${C}" cy="${C}" r="${r}"/>`);
    for (let i=0;i<8;i++){ const a=i/8*T, [x1,y1]=pt(8,a), [x2,y2]=pt(32,a-.22), [x3,y3]=pt(32,a+.22), [x4,y4]=pt(34,a); s+=`<path d="M${x1} ${y1} Q${x2} ${y2} ${x4} ${y4} Q${x3} ${y3} ${x1} ${y1}Z"/>`; }
    dots(50,16,3);
    for (let i=0;i<12;i++){ const a=i/12*T, [x1,y1]=pt(64,a), [x2,y2]=pt(146,a), [c1x,c1y]=pt(120,a-.3), [c2x,c2y]=pt(120,a+.3), [l1,l2]=pt(80,a), [l3,l4]=pt(128,a);
      s+=`<path d="M${x1} ${y1} Q${c1x} ${c1y} ${x2} ${y2} Q${c2x} ${c2y} ${x1} ${y1}Z"/><line x1="${l1}" y1="${l2}" x2="${l3}" y2="${l4}"/>`; }
    for (let i=0;i<12;i++){ const a=(i+.5)/12*T, [x,y]=pt(136,a); s+=`<circle cx="${x}" cy="${y}" r="4" fill="currentColor" stroke="none"/>`; }
    dots(172,36,2.6);
    const n=24, st=T/n;
    for (let i=0;i<n;i++){ const a=i*st, [x1,y1]=pt(196,a), [x2,y2]=pt(196,a+st), [cx,cy]=pt(262,a+st/2), [ix,iy]=pt(222,a+st/2);
      s+=`<path d="M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}"/><circle cx="${ix}" cy="${iy}" r="3.2" fill="currentColor" stroke="none"/>`; }
    dots(280,72,2.2);
    return wrapSVG(s);
  },
  brush(){
    let s=''; for (let r=40;r<=280;r+=34) s+=`<circle cx="300" cy="300" r="${r}" stroke-width="${(2+r/70).toFixed(1)}" stroke-dasharray="${(r*.9).toFixed(0)} ${(r*.25).toFixed(0)}" transform="rotate(${r*3} 300 300)"/>`;
    for (let i=0;i<36;i++){ const a=i/36*Math.PI*2, r1=i%2?286:270; s+=`<line x1="${(300+r1*Math.cos(a)).toFixed(1)}" y1="${(300+r1*Math.sin(a)).toFixed(1)}" x2="${(300+296*Math.cos(a)).toFixed(1)}" y2="${(300+296*Math.sin(a)).toFixed(1)}"/>`; }
    return wrapSVG(s+'<circle cx="300" cy="300" r="14" fill="currentColor" stroke="none"/>');
  },
  texture(){
    let s='', row=0; for (let y=10;y<=600;y+=30,row++) for (let x=(row%2?24:0);x<=624;x+=48) s+=`<path d="M${x-24} ${y} A24 24 0 0 1 ${x+24} ${y}"/>`;
    return wrapSVG(`<g clip-path="url(#mclip)" stroke-width="2">${s}</g><circle cx="300" cy="300" r="290"/>`);
  },
  wheel(){
    let d='M300 300'; for (let a=0;a<=Math.PI*22;a+=.08){ const r=4+a*4; d+=` L${(300+r*Math.cos(a)).toFixed(1)} ${(300+r*Math.sin(a)).toFixed(1)}`; }
    return wrapSVG(`<path d="${d}" stroke-width="2"/><circle cx="300" cy="300" r="290"/>`);
  },
  block(){
    let s=''; const buti=(x,y)=>{ let p=''; for(let k=0;k<4;k++){ const a=k*Math.PI/2, ex=(x+11*Math.cos(a)).toFixed(1), ey=(y+11*Math.sin(a)).toFixed(1); p+=`<ellipse cx="${ex}" cy="${ey}" rx="9" ry="5" transform="rotate(${k*90} ${ex} ${ey})"/>`; } return p+`<circle cx="${x}" cy="${y}" r="3.5" fill="currentColor" stroke="none"/>`; };
    for (let y=30;y<600;y+=60) for (let x=30;x<600;x+=60){ s+=buti(x,y); s+=`<circle cx="${x+30}" cy="${y+30}" r="2.5" fill="currentColor" stroke="none"/>`; }
    return wrapSVG(`<g clip-path="url(#mclip)" stroke-width="2">${s}</g><circle cx="300" cy="300" r="290"/><circle cx="300" cy="300" r="276" stroke-dasharray="2 10"/>`);
  },
  flame(){ // candle making: a flame with glow rings and small flames around
    const fl=(x,y,k,rot)=>`<path transform="translate(${x} ${y}) rotate(${rot}) scale(${k})" d="M0 -40 C18 -16 24 2 0 30 C-24 2 -18 -16 0 -40Z"/><path transform="translate(${x} ${y}) rotate(${rot}) scale(${k})" d="M0 -6 C8 6 8 14 0 22 C-8 14 -8 6 0 -6Z" fill="currentColor" stroke="none"/>`;
    let s=fl(300,290,3.2,0);
    [190,236,290].forEach((r,i)=>{ s+=`<circle cx="300" cy="300" r="${r}" stroke-dasharray="${i===1?'3 12':'none'}"/>`; });
    for (let i=0;i<12;i++){ const a=i/12*Math.PI*2-Math.PI/2; s+=fl((300+262*Math.cos(a)).toFixed(1),(300+262*Math.sin(a)).toFixed(1),.55,i*30); }
    for (let i=0;i<24;i++){ const a=(i+.5)/24*Math.PI*2; s+=`<circle cx="${(300+212*Math.cos(a)).toFixed(1)}" cy="${(300+212*Math.sin(a)).toFixed(1)}" r="3" fill="currentColor" stroke="none"/>`; }
    return wrapSVG(s+'<rect x="262" y="392" width="76" height="110" rx="8"/><line x1="262" y1="420" x2="338" y2="420"/>');
  },
  kids(){
    let s='', seed=7; const rnd=()=>{ seed=(seed*9301+49297)%233280; return seed/233280; };
    const star=(x,y,r)=>{ let p=''; for(let i=0;i<10;i++){ const a=-Math.PI/2+i*Math.PI/5, rr=i%2?r*.45:r; p+=(i?'L':'M')+(x+rr*Math.cos(a)).toFixed(1)+' '+(y+rr*Math.sin(a)).toFixed(1); } return `<path d="${p}Z"/>`; };
    for (let i=0;i<34;i++){ const x=40+rnd()*520, y=40+rnd()*520, k=i%4, z=14+rnd()*18;
      s += k===0 ? star(x,y,z) : k===1 ? `<path d="M${(x-z).toFixed(1)} ${y.toFixed(1)} q${(z/2).toFixed(1)} -${z.toFixed(1)} ${z.toFixed(1)} 0 t${z.toFixed(1)} 0"/>` : k===2 ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(z/2).toFixed(1)}"/>` : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="currentColor" stroke="none"/>`; }
    return wrapSVG(`<g clip-path="url(#mclip)">${s}</g><circle cx="300" cy="300" r="290" stroke-dasharray="14 12"/>`);
  },
};
const motifCache = {};
const motif = name => motifCache[name] || (motifCache[name] = MOTIFS[name]());

/* ============================================================ rendering */
function render(){
  const st = S.settings;
  document.documentElement.lang = S.lang;
  document.title = `${studioName()} · Art workshops in Dehradun`;
  { const bm = document.getElementById('brandmini'); if (bm && (!bm.querySelector('span') || bm.getAttribute('aria-label') !== studioName())) { bm.replaceChildren(...colourName(studioName())); bm.setAttribute('aria-label', studioName()); } }
  let navPaint = document.querySelector('[data-i18n="nav_paint"]');
  if (!navPaint) { const g = document.querySelector('[data-i18n="nav_gift"]'); if (g) { navPaint = el('a',{href:'#commission','data-i18n':'nav_paint'}); g.before(navPaint); } }
  if (navPaint) navPaint.hidden = !commissionsOpen();
  document.querySelectorAll('[data-i18n]').forEach(n => { n.textContent = t(n.dataset.i18n); });
  const navGallery = document.querySelector('[data-i18n="nav_gallery"]'); if (navGallery) { navGallery.hidden = !(S.artworks.length || S.gallery.length || igUrl()); navGallery.setAttribute('href', (S.artworks.length || igUrl()) ? '#artwork' : '#gallery'); }

  const next = upcoming().find(w => w.status!=='cancelled' && (S.cat==='All' || w.category===S.cat));
  const picked = S.cat !== 'All';
  let theme = THEMES[picked ? S.cat : (next && next.category)] || THEMES.default;
  const words = picked ? theme : THEMES.default;
  if (!picked && next) { try { localStorage.setItem('rp-band', theme.band); } catch {} }   // index.html paints its instant placeholder in this colour next time
  else if (!picked) {   // workshops not loaded yet: keep the colour the placeholder showed, so the hero doesn't flash geru
    let rb = ''; try { rb = localStorage.getItem('rp-band') || ''; } catch {}
    theme = {...theme, band: /^#[0-9a-f]{6}$/i.test(rb) ? rb : HERO_FIRST_BAND};
  }
  const usedCats = CATS.filter(c => S.workshops.some(w => w.category===c));
  const groupWA = waLink(`Hi ${studioName()}! I'd like to know about private parties / group bookings.`);

  const hero = el('div',{style:`--band:${theme.band}`}, el('section',{class:'band'},
    el('div',{class:'mandala','aria-hidden':'true',html:motif(theme.motif)}),
    shootingStars(),
    el('div',{class:'cine-vignette','aria-hidden':'true'}),
    el('div',{class:'cine-leak','aria-hidden':'true'}),
    el('div',{class:'wrap hero'},
      el('div',null,
        picked ? el('button',{type:'button',class:'hero-back',onclick:()=>{ S.cat='All'; render(); }}, '← '+t('all_ws')) : null,
        el('div',{class:'hero-id'},
          el('img',{class:'hero-logo',src:'logo-512.png',alt:'',width:'132',height:'132',onerror:logoRetry}),
          el('div',{class:'hero-place'},
            el('span',{class:'eyebrow'}, picked ? catName(S.cat) : (st.city || 'Dehradun · Uttarakhand')),
            el('span',{class:'rule'}),
            el('span',{class:'deva',lang:'hi'},words.deva))),
        el('h1',null, colourName(studioName())),
        el('div',{class:'sub'}, S.lang==='hi' ? words.subHi : words.sub),
        el('p',{class:'lede'}, (S.lang==='hi' && st.taglineHi) ? st.taglineHi : (st.tagline || '')),
        el('ul',{class:'facts'}, t('facts').map(f => el('li',null,f))),
        el('div',{class:'hero-actions'},
          el('a',{class:'btn btn-onband',href:'#calendar'},t('see_all')),
          el('button',{type:'button',class:'btn btn-linkband',onclick:openQuiz},'✦ '+t('find_btn')),
          el('a',{class:'btn btn-linkband',href:'#groups'},t('parties'))),
        usedCats.length > 1 ? el('div',{class:'explore',role:'group','aria-label':t('explore')},
          el('span',{class:'eyebrow'},t('explore')),
          ['All',...usedCats].map(c => el('button',{type:'button','aria-pressed':S.cat===c,onclick:()=>{S.cat=c;render();}}, c==='All'?t('everything'):catName(c)))) : null
      ),
      nextTicket(next)
    )
  ), el('div',{class:'band-edge','aria-hidden':'true'}));

  const crafts = S.lang==='hi' ? ['ऐपण','पेंटिंग','टेक्सचर आर्ट','मोमबत्ती बनाना','ठप्पा छपाई','वॉटरकलर','पेंट एंड सिप','बच्चों का क्लब'] : ['Aipan','Painting','Texture art','Candle making','Block printing','Watercolour','Paint & sip','Kids’ art club'];
  const marquee = el('div',{class:'marquee','aria-label':crafts.join(', ')}, el('div',{class:'track','aria-hidden':'true'}, [...crafts,...crafts].map(c => el('span',null,c))));

  const list = upcoming().filter(w => w.status!=='cancelled' && (S.cat==='All' || w.category===S.cat));   // cancelled workshops drop off the calendar
  const chips = el('div',{class:'chips',role:'group'}, ['All',...usedCats].map(c => el('button',{type:'button',class:'chip','aria-pressed':S.cat===c,onclick:()=>{S.cat=c;render();}}, c==='All'?t('everything'):catName(c))));
  let grid;
  if (!S.loaded) grid = el('div',{class:'empty'},t('loading'));
  else if (!list.length) grid = el('div',{class:'empty'}, S.workshops.length ? t('none_cat') : t('none'));
  else grid = el('div',{class:'grid'}, list.map(workshopCard));

  const notice = S.error && !S.workshops.length ? el('div',{class:'notice'},'The workshop calendar couldn’t load. Check your connection and refresh the page.')
    : S.error ? el('div',{class:'notice'},'Showing the last saved calendar. Seat counts may be out of date.') : null;

  document.getElementById('app').replaceChildren(...[
    S.demo ? el('div',{class:'demo'},'Sample calendar. Connect your Google Sheet in config.js to show real workshops (see README).') : null,
    festivalBanner(),
    hero, marquee,
    el('main',{class:'wrap',id:'calendar'},
      notice,
      el('section',{class:'block wk-block',id:'workshops'},
        el('div',{class:'section-head'}, el('h2',null,t('upcoming')),
          el('button',{type:'button',class:'quiz-link',onclick:openQuiz}, t('not_sure'),' ', el('b',null,t('find_btn')+' →'))),
        chips, grid),
      aboutSection(st),
      artworkSection(),
      gallerySection(),
      reviewsSection(),
      commissionSection(),
      aipanSection(),
      textureSection(),
      giftSection(),
      faqSection(st),
      makerySection(),
      // left column: Parties & groups, then (from enhance.js) How booking works, then the thought for today; right: Visit & pay
      el('div',{class:'split',id:'groups'}, el('div',{class:'g-left'}, groupsPanel(groupWA), quoteSection()), visitPanel(st))
    ),
    feedbackStrip(),
    el('footer',null, el('div',{class:'wrap'},
      el('span',null, `© ${new Date().getFullYear()} ${studioName()} · ${st.city||'Dehradun, Uttarakhand'}`),
      igUrl() ? el('a',{class:'footer-ig',href:igUrl(),target:'_blank',rel:'noopener'}, igIcon(), ' ', igHandle()) : null,
      fbUrl() ? el('a',{class:'footer-ig',href:fbUrl(),target:'_blank',rel:'noopener','aria-label':'Facebook'}, fbIcon(), ' Facebook') : null,
      el('nav',{class:'footer-seo','aria-label':S.lang==='hi'?'कार्यशालाएँ':'Workshops in Dehradun'},
        ...[['art-classes-dehradun','Art classes in Dehradun'],['kids-art-classes-dehradun','Kids’ art classes'],['aipan-workshop-dehradun','Aipan workshop'],['candle-making-workshop-dehradun','Candle making'],['paint-and-sip-dehradun','Paint & Sip'],['texture-art-workshop-dehradun','Texture art']].flatMap(([u,n],i)=>[i?' · ':null, el('a',{href:'/'+u+'/'}, n)]).filter(Boolean)),
      el('span',{class:'footer-legal'},
        el('a',{href:'privacy.html'}, S.lang==='hi'?'गोपनीयता नीति':'Privacy policy'), ' · ',
        el('a',{href:'terms.html'}, S.lang==='hi'?'शर्तें और रिफ़ंड':'Terms & refunds'), ' · ',
        el('a',{href:'privacy.html#grievance'}, S.lang==='hi'?'शिकायत अधिकारी':'Grievance officer'), ' · ',
        el('button',{type:'button',class:'linklike',onclick:()=>consentBanner(true)}, S.lang==='hi'?'गोपनीयता विकल्प':'Privacy choices')),
      S.updated ? el('span',{class:'updated'}, 'Calendar updated '+new Date(S.updated).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})) : null))
  ].filter(Boolean));
  lockHeroText();
  updateStructuredData();
  waButton();
  setupCollapsible();
  addBlobs();
  setupMotion();
}


/* ===== colour pass: brighter sections, paint splashes, playful details (kept here so only app.js needs updating) ===== */
(function(){ if (document.getElementById('colour-css')) return; const st = document.createElement('style'); st.id = 'colour-css'; st.textContent = `
:root{--marigold:#e3a127;--rhodo:#c8456a;--sky:#3b78a8;--teal:#23877c;--lav:#7357a4;--turmeric:#f0c43c}
html,body{overflow-x:clip}
/* full-width colour washes behind alternate sections */
.wk-block,#try-aipan,#try-texture,#reviews,#faq,#about{position:relative;isolation:isolate;padding-block:46px 50px}
.wk-block{margin-top:0;padding-top:30px}
.wk-block::before,#try-aipan::before,#try-texture::before,#reviews::before,#faq::before,#about::before{content:"";position:absolute;top:0;bottom:0;left:calc(50% - 50vw);right:calc(50% - 50vw);z-index:-2;background:var(--wash)}
.wk-block{--wash:rgba(227,161,39,.16);--accent:var(--marigold)}
#artwork{--accent:var(--rhodo)}
#try-aipan{--wash:rgba(59,120,168,.14);--accent:var(--sky)}
#try-texture{--wash:rgba(227,161,39,.17);--accent:var(--marigold)}
#reviews{--wash:rgba(200,69,106,.12);--accent:var(--rhodo)}
#gift{--accent:var(--marigold)}
#faq{--wash:rgba(227,161,39,.16);--accent:var(--marigold)}   /* workshop questions: same marigold as the workshop section */
#about{--wash:rgba(115,87,164,.13);--accent:var(--lav);margin-top:64px}
/* paint speckles on the workshop wash */
.wk-block::after,#try-aipan::after,#try-texture::after,#reviews::after,#faq::after,#about::after{content:"";position:absolute;top:0;bottom:0;left:calc(50% - 50vw);right:calc(50% - 50vw);z-index:-1;pointer-events:none;opacity:.55;
  background:
   radial-gradient(circle at 12% 18%,var(--rhodo) 0 4px,transparent 5px),radial-gradient(circle at 88% 10%,var(--sky) 0 6px,transparent 7px),
   radial-gradient(circle at 94% 46%,var(--teal) 0 3px,transparent 4px),radial-gradient(circle at 4% 62%,var(--marigold) 0 7px,transparent 8px),
   radial-gradient(circle at 70% 96%,var(--lav) 0 5px,transparent 6px),radial-gradient(circle at 30% 98%,var(--turmeric) 0 6px,transparent 7px)}
/* hand-drawn underline under section headings */
.section-head h2,.block-head h2,#reviews h2,#faq h2,#gift h2{position:relative;display:inline-block;padding-bottom:10px}
.section-head h2::after,.block-head h2::after,#about h2::after{content:"";position:absolute;left:0;bottom:-2px;width:min(180px,70%);height:12px;background:var(--accent,var(--geru));
  -webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 180 12'%3E%3Cpath d='M2 8c20-6 38-6 58-2s40 5 60 0 38-5 58 0' fill='none' stroke='black' stroke-width='4' stroke-linecap='round'/%3E%3C/svg%3E") no-repeat 0 0/100% 100%;
  mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 180 12'%3E%3Cpath d='M2 8c20-6 38-6 58-2s40 5 60 0 38-5 58 0' fill='none' stroke='black' stroke-width='4' stroke-linecap='round'/%3E%3C/svg%3E") no-repeat 0 0/100% 100%}
#about h2{position:relative;padding-bottom:14px}
/* floating paint blobs */
.wk-block .rp-blob,#try-aipan .rp-blob,#try-texture .rp-blob,#faq .rp-blob,#about .rp-blob,#reviews .rp-blob{display:block}
.rp-blob{display:none;position:absolute;z-index:-1;pointer-events:none;width:220px;height:220px;background:var(--c);opacity:.28;
  -webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Cpath d='M41 -4C59 10 82 24 89 46S83 95 63 108 12 121-12 113-61 84-74 60-87 4-68-14-18-21 41-4Z' transform='translate(100 90)'/%3E%3Ccircle cx='170' cy='170' r='12'/%3E%3Ccircle cx='28' cy='178' r='7'/%3E%3C/svg%3E") no-repeat center/contain;
  mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Cpath d='M41 -4C59 10 82 24 89 46S83 95 63 108 12 121-12 113-61 84-74 60-87 4-68-14-18-21 41-4Z' transform='translate(100 90)'/%3E%3Ccircle cx='170' cy='170' r='12'/%3E%3Ccircle cx='28' cy='178' r='7'/%3E%3C/svg%3E") no-repeat center/contain}
.rp-blob.r{right:-90px;top:-40px}.rp-blob.l{left:-110px;bottom:-30px;width:180px;height:180px;transform:rotate(140deg)}
@media (prefers-reduced-motion:no-preference){.rp-blob{animation:rpfloat 9s ease-in-out infinite alternate}.rp-blob.l{animation-duration:11s}}
@keyframes rpfloat{from{translate:0 0;rotate:0deg}to{translate:10px -14px;rotate:8deg}}
/* hero: logo with the place name beside it */
.hero-id{display:flex;align-items:center;gap:22px;margin-bottom:6px}
.hero-id .hero-logo,.hero-id .rb-logo{margin-bottom:0;flex:none}   /* sticker logo (enhance.js) takes the plain logo's place without moving the hero */
.hero-id .rb-logo{position:relative;width:132px;height:132px;transform:rotate(-6deg)}
@media (max-width:760px){.hero-id .rb-logo{width:104px;height:104px}}
.hero-place{display:flex;flex-direction:column;align-items:flex-start;gap:10px;min-width:0}
.hero-place .eyebrow{opacity:1;letter-spacing:.14em}
.hero-place .rule{display:block;width:56px;height:2px;background:#ffd27a;border-radius:2px}
.hero-place .deva{font-size:38px;line-height:1.25;color:#ffd27a;opacity:1;text-shadow:0 2px 0 rgba(0,0,0,.15)}
@media (max-width:760px){.hero-id{gap:16px}.hero-place{gap:8px}.hero-place .eyebrow{font-size:12px}.hero-place .deva{font-size:32px}}
/* confetti of paint dots on the hero */
.band::after{content:"";position:absolute;inset:0;pointer-events:none;opacity:.85;
  background:
   radial-gradient(circle at 96% 52%,#f0c43c 0 6px,transparent 7px),radial-gradient(circle at 44% 1.5%,#ffb8c8 0 4px,transparent 5px),
   radial-gradient(circle at 54% 78%,#b5dcff 0 5px,transparent 6px),radial-gradient(circle at 92% 86%,#f0c43c 0 7px,transparent 8px),
   radial-gradient(circle at 70% 3%,#8fd3c3 0 3px,transparent 4px),radial-gradient(circle at 30% 92%,#ffb8c8 0 6px,transparent 7px),
   radial-gradient(circle at 97% 20%,#b5dcff 0 4px,transparent 5px),radial-gradient(circle at 82% 6%,#f0c43c 0 3px,transparent 4px)}
.band .hero{position:relative;z-index:1}
/* colourful craft strip */
.marquee span:nth-child(4n+1){color:#ffd27a}.marquee span:nth-child(4n+2){color:#ffb8c8}.marquee span:nth-child(4n+3){color:#b5dcff}.marquee span:nth-child(4n+4){color:#fbf5ef}
/* workshop cards: lift with their own colour */
.card{transition:transform .25s ease,box-shadow .25s ease}
.card:hover{transform:translateY(-4px);box-shadow:0 18px 34px -16px color-mix(in srgb,var(--band,#9b3a22) 70%,transparent)}
.card .date{background:color-mix(in srgb,var(--band,#9b3a22) 14%,var(--surface));color:var(--band,var(--geru))}
.wk-block .chip[aria-pressed="true"],#artwork .chip[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:#fff}
#artwork .chip[aria-pressed="true"] small{background:rgba(255,255,255,.25)}
/* FAQ: colourful toggles */
.faq-item{transition:border-color .2s}
.faq-item[open]{border-color:var(--teal)}
.faq-item:nth-child(4n+1) summary>:last-child{--q:var(--teal)}.faq-item:nth-child(4n+2) summary>:last-child{--q:var(--marigold)}
.faq-item:nth-child(4n+3) summary>:last-child{--q:var(--rhodo)}.faq-item:nth-child(4n+4) summary>:last-child{--q:var(--sky)}
.faq-item summary>:last-child{background:color-mix(in srgb,var(--q,var(--geru)) 16%,transparent)!important;color:var(--q,var(--geru))!important}
/* workshop questions in workshop marigold, Makery questions in Makery teal */
#faq .faq-item summary>:last-child{--q:var(--marigold)}#faq .faq-item[open]{border-color:var(--marigold)}
#faq .faq-item{border-color:rgba(227,161,39,.35)}
.mk-faq .faq-item summary>:last-child{--q:var(--teal)}.mk-faq .faq-item[open]{border-color:var(--teal)}
.mk-faq .faq-item{border-color:rgba(35,135,124,.35)}
/* about: colourful point rules */
.pillars li:nth-child(1){border-color:var(--marigold)}.pillars li:nth-child(2){border-color:var(--teal)}.pillars li:nth-child(3){border-color:var(--rhodo)}
/* reviews: soft colour cards */
#reviews .review,#reviews article{border-top:4px solid var(--rhodo)}
/* footer: a row of paint dots in the studio colours */
footer{position:relative;border-top:0;padding-top:34px}
footer::before{content:"";position:absolute;left:0;right:0;top:0;height:12px;
  background:linear-gradient(90deg,var(--geru) 0 16.6%,var(--marigold) 0 33.3%,var(--rhodo) 0 50%,var(--sky) 0 66.6%,var(--teal) 0 83.3%,var(--lav) 0);
  -webkit-mask:radial-gradient(circle,#000 4.5px,transparent 5px) 0 50%/22px 12px repeat-x;mask:radial-gradient(circle,#000 4.5px,transparent 5px) 0 50%/22px 12px repeat-x}
@media (max-width:720px){.wk-block,#try-aipan,#try-texture,#reviews,#faq,#about{padding-block:34px 38px}.rp-blob{width:120px;height:120px;opacity:.22}.rp-blob.r{right:-62px;top:-48px}.rp-blob.l{left:-70px;width:110px;height:110px}}
`; document.head.append(st); })();
/* add two paint blobs to each colourful section after every render */
function addBlobs(){
  const sets = {workshops:['var(--rhodo)','var(--teal)'], 'try-aipan':['var(--teal)','var(--sky)'], 'try-texture':['var(--rhodo)','var(--marigold)'], reviews:['var(--marigold)','var(--rhodo)'], faq:['var(--lav)','var(--teal)'], about:['var(--rhodo)','var(--lav)']};
  Object.entries(sets).forEach(([id, [a, b]]) => { const s = document.getElementById(id); if (!s || s.querySelector('.rp-blob')) return;
    s.prepend(el('span',{class:'rp-blob r','aria-hidden':'true',style:`--c:${a}`}), el('span',{class:'rp-blob l','aria-hidden':'true',style:`--c:${b}`})); });
}


/* ===== scroll motion: reveal-on-scroll, parallax hero, colourful progress bar (kept here so only app.js needs updating) ===== */
const REDUCE_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)');
(function(){ if (document.getElementById('motion-css')) return; const st = document.createElement('style'); st.id = 'motion-css'; st.textContent = `
.rv{opacity:0;transform:translateY(34px) scale(.985);transition:opacity .75s ease,transform .8s cubic-bezier(.2,.75,.2,1);transition-delay:calc(var(--i,0) * 90ms)}
.rv.rv-in{opacity:1;transform:none}
.section-head.rv h2::after,.block-head.rv h2::after{transform:scaleX(0);transform-origin:left center;transition:transform .9s cubic-bezier(.6,0,.2,1) .35s}
.section-head.rv-in h2::after,.block-head.rv-in h2::after{transform:scaleX(1)}
#rp-progress{position:fixed;left:0;top:0;height:4px;width:100%;z-index:80;pointer-events:none;transform-origin:left center;transform:scaleX(0);
  background:linear-gradient(90deg,#9b3a22,#e3a127,#c8456a,#3b78a8,#23877c,#7357a4)}
.band .hero>*{will-change:transform}
`; document.head.append(st); })();

let motionIO = null;
const MOTION_TARGETS = ['.section-head','.chips','.block-head','.art-filters','.commission','.aipan','.gifts > *','.faq-item','.about > *','.pillars li','.split > *','.reviews > *','.reviews-empty'];
function setupMotion(){
  if (REDUCE_MOTION.matches || !('IntersectionObserver' in window)) return;
  if (!motionIO) motionIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const n = e.target; motionIO.unobserve(n); n.classList.add('rv-in');
    const wait = 950 + (parseFloat(getComputedStyle(n).getPropertyValue('--i')) || 0) * 90;
    setTimeout(() => n.classList.remove('rv', 'rv-in'), wait);   // back to normal so hovers stay snappy
  }), {rootMargin:'0px 0px -8% 0px', threshold:0.08});
  const app = document.getElementById('app'); if (!app) return;
  app.querySelectorAll(MOTION_TARGETS.join(',')).forEach(n => {
    if (n.dataset.rvDone) return; n.dataset.rvDone = '1';
    if (n.getBoundingClientRect().top < window.innerHeight * 0.92 && n.getBoundingClientRect().bottom > 0) return; // already on screen: no flash
    const sibs = n.parentElement ? [...n.parentElement.children].filter(c => c.matches(MOTION_TARGETS.join(','))) : [];
    n.style.setProperty('--i', String(Math.min(Math.max(sibs.indexOf(n), 0), 5) % 3));
    n.classList.add('rv'); motionIO.observe(n);
  });
  startParallax();
}

let parallaxOn = false;
function startParallax(){
  if (parallaxOn) return; parallaxOn = true;
  let bar = document.getElementById('rp-progress');
  if (!bar) { bar = document.createElement('div'); bar.id = 'rp-progress'; bar.setAttribute('aria-hidden','true'); document.body.appendChild(bar); }
  let ticking = false;
  const frame = () => {
    ticking = false;
    const y = window.scrollY, vh = window.innerHeight, doc = document.documentElement;
    const max = Math.max(1, doc.scrollHeight - vh);
    bar.style.transform = `scaleX(${Math.min(1, y / max)})`;
    const band = document.querySelector('.band');
    if (band && y < band.offsetHeight + 200) {
      const m = band.querySelector('.mandala'); if (m) m.style.transform = `translateY(calc(-50% + ${y * 0.22}px)) rotate(${y * 0.06}deg)`;
      const hero = null; if (hero) {   // hero text/ticket effects come from enhance.js; only the mandala moves here
        const kids = hero.children;
        if (kids[0]) { kids[0].style.transform = `translateY(${y * 0.14}px)`; kids[0].style.opacity = String(Math.max(0.5, 1 - y / (band.offsetHeight * 1.6))); }
        if (kids[1]) kids[1].style.transform = `translateY(${y * -0.06}px)` + (kids[1].classList.contains('ticket') ? ' rotate(1.5deg)' : '');
      }
    }
    document.querySelectorAll('.rv:not(.rv-in)').forEach(n => {   // safety net: never leave anything hidden on screen
      const r = n.getBoundingClientRect(); if (r.width && r.top < vh * 0.95 && r.bottom > 0) { n.classList.add('rv-in'); if (motionIO) motionIO.unobserve(n); setTimeout(() => n.classList.remove('rv', 'rv-in'), 1000); }
    });
    document.querySelectorAll('.rp-blob').forEach(b => {
      const r = b.parentElement.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return;
      b.style.transform = `translateY(${(r.top + r.height / 2 - vh / 2) * -0.12}px)` + (b.classList.contains('l') ? ' rotate(140deg)' : '');
    });
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  window.addEventListener('scroll', onScroll, {passive:true});
  window.addEventListener('resize', onScroll, {passive:true});
  frame();
}

/* ---- collapsible sections on phones: shorter page, tap "Show" to open */
const COLLAPSE = ['gallery','try-aipan','try-texture','reviews','gift','faq'];
const openSecs = new Set();
const phone = () => window.matchMedia('(max-width: 720px)').matches;
function setupCollapsible(){
  const hi = S.lang==='hi', mobile = phone();
  COLLAPSE.forEach(id => {
    const sec = document.getElementById(id); if (!sec) return;
    const head = sec.querySelector(':scope > .block-head, :scope > .ap-text');
    if (!head) return;
    let btn = sec.querySelector('.cl-toggle');
    if (!mobile) { sec.classList.remove('collapsible','is-collapsed'); if (btn) btn.remove(); return; }
    const open = openSecs.has(id);
    sec.classList.add('collapsible'); sec.classList.toggle('is-collapsed', !open);
    if (!btn) {
      btn = el('button',{type:'button',class:'cl-toggle','aria-controls':id});
      btn.addEventListener('click', () => { openSecs.has(id) ? openSecs.delete(id) : openSecs.add(id); setupCollapsible(); if (!openSecs.has(id)) sec.scrollIntoView({block:'start'}); });
      const after = head.querySelector(':scope > .desc');
      if (head.classList.contains('ap-text') && after) after.after(btn); else head.append(btn);
    }
    btn.setAttribute('aria-expanded', String(open));
    btn.replaceChildren(el('span',null, open ? (hi?'कम दिखाएँ':'Show less') : (hi?'देखें':'Show')), el('span',{class:'cl-chev','aria-hidden':'true'}, open ? '▴' : '▾'));
  });
}
function openSection(id){ const ids = id==='try-aipan' ? ['try-aipan','try-texture'] : [id]; let changed = false;
  ids.forEach(i => { if (COLLAPSE.includes(i) && !openSecs.has(i)) { openSecs.add(i); changed = true; } }); if (changed) setupCollapsible(); }
document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href^="#"]'); if (a) openSection(a.getAttribute('href').slice(1)); }, true);
window.addEventListener('hashchange', () => openSection(location.hash.slice(1)));
if (location.hash) openSection(location.hash.slice(1));
let rsT; window.addEventListener('resize', () => { clearTimeout(rsT); rsT = setTimeout(setupCollapsible, 200); });
(function(){ const st = document.createElement('style'); st.textContent = `
.collapsible.is-collapsed > :not(.block-head):not(.ap-text){display:none!important}
.aipan.is-collapsed .ap-text > :not(.eyebrow):not(h2):not(.desc):not(.cl-toggle){display:none!important}
.collapsible.is-collapsed .block-head{margin-bottom:0}
.cl-toggle{display:inline-flex;align-items:center;gap:6px;margin-top:10px;min-height:40px;padding:8px 16px;border-radius:999px;border:1.5px solid var(--geru);background:var(--surface);color:var(--geru);font:inherit;font-weight:700;font-size:14px;cursor:pointer}
.cl-toggle:hover{background:var(--geru-soft)}
.cl-chev{font-size:12px}
.collapsible .block-head{flex-wrap:wrap}`; document.head.append(st); })();

function seatMeter(w){
  const left = seatsLeft(w), total = Number(w.seats)||0, pct = total ? Math.round((total-left)/total*100) : 0;
  const full = left<=0, hot = !full && left <= Math.max(2, Math.ceil(total*0.25));
  return el('div',null,
    el('div',{class:'meter'+(hot||full?' hot':'')}, el('i',{style:`width:${pct}%`})),
    el('div',{class:'seats'+(full?' full':hot?' hot':''),style:'margin-top:5px'}, full ? t('full') : t('seats_left',left,total)));
}
/* Bookings open 14 days before a workshop. Launch rule: only the 20 Dec Christmas workshop opens first; everything
 * after it opens no earlier than 21 Dec. Until then the card shows "I'm interested", which collects details. */
const BOOKING_WINDOW_DAYS = 14, LAUNCH_FIRST_END = '2026-12-20', LAUNCH_REST_FROM = '2026-12-21';
function bookingOpens(w){
  let o = iso(new Date(parseD(w.date).getTime() - BOOKING_WINDOW_DAYS * 864e5));
  if (w.date > LAUNCH_FIRST_END && o < LAUNCH_REST_FROM) o = LAUNCH_REST_FROM;
  return o;
}
const bookingOpen = w => todayISO() >= bookingOpens(w);
const bookOrInterest = w => bookingOpen(w) ? openBooking(w) : openInterest(w);
function bookOrWait(w){
  if (w.status==='cancelled') return null;
  if (!bookingOpen(w)) { const hi = S.lang==='hi';
    return el('div',{class:'interest-wrap'},
      el('button',{type:'button',class:'btn btn-primary btn-interest',onclick:()=>openInterest(w)}, hi?'मुझे रुचि है':'I’m interested'),
      el('small',{class:'opens-note'}, (hi?'बुकिंग खुलेगी ':'Bookings open ') + fmtDay(bookingOpens(w)))); }
  return seatsLeft(w) <= 0 ? el('button',{type:'button',class:'btn btn-ghost',onclick:()=>openWaitlist(w)},t('waitlist'))
                           : el('button',{type:'button',class:'btn btn-primary',onclick:()=>openBooking(w)},t('book'));
}
function dateBox(w){ const d = parseD(w.date);   // month on top, big day, weekday below (e.g. DEC · 20 · SUN)
  return el('div',{class:'datebox'}, el('span',{class:'db-m'},fmtMonth(w.date)), el('b',null,d.getDate()), el('span',{class:'db-w'},d.toLocaleDateString(loc(),{weekday:'short'}))); }
/* Workshop titles: the key word (Christmas, Aipan, a festival…) is coloured, the rest stays plain. */
const TITLE_KEY = /(Christmas|क्रिसमस|Aipan|ऐपण|Diwali|दिवाली|Holi|होली|Rakhi|राखी|Winter)/;
const wTitleNode = w => { const s = wTitle(w), m = s.match(TITLE_KEY); if (!m) return s;
  return [s.slice(0, m.index), el('span',{class:'tkey'+(/Christmas|क्रिसमस/.test(m[1])?' tkey-xmas':'')}, m[1]), s.slice(m.index + m[1].length)].filter(Boolean); };

function nextTicket(w){
  if (!w) return el('aside',{class:'ticket'}, el('div',{class:'ticket-top'}, el('div',{class:'eyebrow'},t('next_ws')), el('h3',{style:'margin-top:10px'}, S.loaded ? 'New dates coming soon' : t('loading'))));
  return el('aside',{class:'ticket','aria-label':t('next_ws')},
    el('div',{class:'ticket-top'},
      el('div',{class:'eyebrow'},t('next_ws')),
      el('div',{class:'ticket-head'}, dateBox(w), el('div',{style:'min-width:0'}, el('div',{class:'cat'}, catName(w.category)), el('h3',null,...[wTitleNode(w)].flat()))),
      el('div',{class:'meta',style:'margin-top:10px'}, `${fmtDay(w.date)} · ${fmtTime(w.start)} · ${fmtDur(w.durationMins)}`)),
    el('div',{class:'ticket-perf'}),
    el('div',{class:'ticket-bottom'}, seatMeter(w),
      el('div',{class:'ticket-row'}, el('div',{class:'price'}, ...wPrice(w)), bookOrWait(w))));
}

function workshopCard(w){
  const th = THEMES[w.category] || THEMES.default;
  const top = w.photo
    ? el('div',{class:'card-photo'}, el('img',{src:w.photo,alt:wTitle(w),loading:'lazy'}), el('span',{class:'card-photo-label'},t('make_label')))
    : el('div',{class:'card-band',style:`background:${th.band}`}, el('div',{class:'card-band-motif','aria-hidden':'true',html:motif(th.motif)}), el('span',{class:'deva'},th.deva));
  // tapping anywhere on the card (except its own buttons) opens the larger detail view; the title is the keyboard target
  return el('article',{class:'card ws-card'+(w.photo?' has-photo':''),style:`--band:${th.band}`,onclick:e=>{ if (!e.target.closest('button:not(.ws-open),a')) openWorkshop(w); }},
    top,
    el('div',{class:'card-body'},
      el('div',{class:'when'}, dateBox(w), el('div',{style:'min-width:0'}, el('div',{class:'cat'}, catName(w.category)), el('h3',null, el('button',{type:'button',class:'ws-open','aria-haspopup':'dialog'}, ...[wTitleNode(w)].flat())))),
      el('div',{class:'meta'}, `${fmtDay(w.date)} · ${fmtTime(w.start)} · ${fmtDur(w.durationMins)}${w.level?' · '+wLevel(w):''}`),
      wDesc(w) ? el('p',{class:'desc'}, wDesc(w)) : null,
      w.status==='cancelled' ? el('span',{class:'pill bad'},t('cancelled')) : seatMeter(w),
      el('div',{class:'cardfoot'}, el('div',{class:'price'}, ...wPrice(w)), bookOrWait(w))));
}

/* Workshop detail: the card, enlarged, with everything a visitor needs before booking. */
function openWorkshop(w){
  const th = THEMES[w.category] || THEMES.default, hi = S.lang==='hi', st = S.settings || {};
  const atCafe = /caf[eé]/i.test(`${w.title} ${w.description||''}`);   // e.g. Paint & Sip runs at a partner café, not the hall
  const place = atCafe ? (hi ? 'पार्टनर कैफ़े (पता बुकिंग के बाद WhatsApp पर)' : 'Partner café (address sent after booking)')
    : st.address ? st.address.split(',').slice(0,2).join(',') : (st.city || 'Dehradun');
  const kids = /kid|child|camp|club/i.test(w.category + ' ' + w.title);
  const inc = hi ? ['सारी सामग्री और एप्रन', 'कलाकार की कदम-दर-कदम मदद', kids ? 'बच्चे अपनी बनाई चीज़ घर ले जाते हैं' : 'अपनी बनाई चीज़ घर ले जाइए']
                 : ['All materials and an apron', 'Step-by-step guidance from the artist', kids ? 'Children take home what they make' : 'Take home what you make'];
  const ask = waLink(`Hi ${studioName()}! I have a question about "${wTitle(w)}" on ${fmtDay(w.date)}.`);
  track('view_workshop', {workshop: w.title});
  const top = w.photo
    ? el('div',{class:'wsd-top wsd-photo'}, el('img',{src:w.photo,alt:wTitle(w)}))
    : el('div',{class:'wsd-top',style:`background:${th.band}`}, el('div',{class:'card-band-motif wsd-motif','aria-hidden':'true',html:motif(th.motif)}), el('span',{class:'deva',lang:'hi'},th.deva));
  openModal(el('div',{class:'modal wsd',role:'dialog','aria-modal':'true','aria-labelledby':'wsd-title',style:`--band:${th.band}`},
    top,
    el('button',{type:'button',class:'lb-x wsd-x',onclick:closeModal,'aria-label':t('close')},'×'),
    el('div',{class:'wsd-body'},
      el('div',{class:'when'}, dateBox(w), el('div',{style:'min-width:0'}, el('div',{class:'cat'}, catName(w.category)), el('h2',{id:'wsd-title'}, ...[wTitleNode(w)].flat()))),
      el('ul',{class:'wsd-facts'},
        el('li',null, el('span',{'aria-hidden':'true'},'📅'), fmtDay(w.date)),
        el('li',null, el('span',{'aria-hidden':'true'},'⏰'), `${fmtTime(w.start)} · ${fmtDur(w.durationMins)}`),
        w.level ? el('li',null, el('span',{'aria-hidden':'true'},'🎨'), wLevel(w)) : null,
        el('li',null, el('span',{'aria-hidden':'true'},'📍'), place)),
      wDesc(w) ? el('p',{class:'wsd-desc'}, wDesc(w)) : null,
      el('div',{class:'wsd-inc'}, el('b',null, hi?'शामिल':'Included'), el('ul',null, inc.map(x => el('li',null,x)))),
      w.status==='cancelled' ? el('span',{class:'pill bad'},t('cancelled')) : seatMeter(w),
      w.status!=='cancelled' ? el('a',{class:'wsd-cal',href:calLink(w),target:'_blank',rel:'noopener'},'📅 '+t('add_cal')) : null,
      el('div',{class:'wsd-foot'},
        el('div',{class:'price'}, ...wPrice(w)),
        el('div',{class:'wsd-btns'},
          el('button',{type:'button',class:'btn btn-ghost wsd-close',onclick:closeModal}, t('close')),
          ask ? el('a',{class:'btn btn-ghost',href:ask,target:'_blank',rel:'noopener'}, hi?'सवाल पूछें':'Ask a question') : null,
          bookOrWait(w))))), 'wsd-overlay');
}
(function(){ const st = document.createElement('style'); st.textContent = `
.ws-card{cursor:pointer}
.ws-open{all:unset;cursor:pointer;font:inherit;color:inherit;text-align:left}
.ws-open:focus-visible{outline:2px solid var(--geru);outline-offset:3px;border-radius:4px}
.wsd{position:relative;padding:0;overflow:hidden;overflow:clip;max-width:560px}   /* clip, not hidden: lets the price bar stick */
html.modal-open{overflow:hidden}
.wsd-top{position:relative;height:150px;overflow:hidden;color:#fff;display:flex;align-items:flex-end;padding:0 22px 16px}
.wsd-top .deva{font-size:26px;position:relative}
.wsd-motif{width:340px;height:340px;right:-70px;top:-110px}
.wsd-photo{height:auto;padding:0;display:block}
.wsd-photo img{width:100%;max-height:300px;object-fit:cover;display:block}
.wsd-x{top:12px;right:12px}
.wsd-body{padding:20px 22px 22px;display:flex;flex-direction:column;gap:14px}
.wsd-body .when{display:flex;gap:12px;align-items:flex-start}
.wsd-body h2{font-size:24px;line-height:1.2;margin:2px 0 0}
.wsd-body .datebox{background:color-mix(in srgb,var(--band) 14%,var(--surface));color:var(--band)}
.wsd-facts{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:8px 14px;font-size:14.5px}
.wsd-facts li{display:flex;gap:8px;align-items:flex-start;line-height:1.35}
.wsd-desc{margin:0;font-size:16px;line-height:1.55}
.wsd-inc{background:color-mix(in srgb,var(--band) 8%,var(--surface));border-radius:14px;padding:12px 16px}
.wsd-inc b{font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--band)}
.wsd-inc ul{margin:6px 0 0;padding-left:20px;font-size:14.5px;line-height:1.55}
/* price and Book button stay pinned to the bottom of the screen while the details scroll */
.wsd-foot{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;position:sticky;bottom:-24px;z-index:2;   /* -24px = the overlay's bottom padding, so the bar sits flush with the screen edge */background:var(--surface);margin:0 -22px -22px;padding:14px 22px calc(14px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--line);box-shadow:0 -8px 18px rgba(40,20,10,.06)}
.wsd-foot .price{font-size:24px;font-weight:800}
.price .was{font-size:.62em;font-weight:600;color:var(--muted,#7a6f66);text-decoration-thickness:2px;text-decoration-color:#c0392b}
.incl-note{margin:-4px 0 10px;font-size:13px;font-weight:600;color:var(--deodar,#2f5240)}
.incl-note::before{content:'✓ '}
.gc-ref{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:10px 0}
.gc-next{margin:14px 0 10px}
.gc-preview{position:relative}
.gc-preview canvas{filter:saturate(.85);opacity:.9}
.gc-stamp{display:inline-block;margin:0 0 8px;background:#1f1a17;color:#fff;font-size:12px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;border-radius:99px;padding:5px 12px}
.gc-get{margin:14px 0 0;font-size:15px}
.gift-grid:has(> :only-child){grid-template-columns:minmax(0,560px)}
.linkbtn{background:none;border:0;padding:0;font:inherit;font-weight:700;color:var(--geru);cursor:pointer;text-decoration:underline;text-underline-offset:3px}
.pay-apps{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}
.pay-app{background:var(--surface);border:1px solid var(--line);color:var(--ink);font-weight:700}
.pay-app:hover{border-color:var(--deodar);color:var(--deodar)}
.pay-claim{margin:14px 0 6px;padding-top:12px;border-top:1px dashed var(--line);display:grid;gap:6px}
.pay-claim-row{display:flex;gap:8px;flex-wrap:wrap}
.pay-claim-row input{flex:1 1 180px;min-width:0}
.pay-claimed{font-weight:700;color:var(--deodar);margin:12px 0 4px}
.tkey{color:var(--band,var(--geru))}
.tkey-xmas{color:#c0392b}
.footer-seo{display:block;width:100%;font-size:13.5px;line-height:1.9;margin:6px 0}
.footer-seo a{color:inherit}
.interest-wrap{display:flex;flex-direction:column;align-items:flex-end;gap:4px}
@media (max-width:760px){.interest-wrap{align-items:flex-start}}
.opens-note{font-size:12.5px;color:var(--muted);font-weight:600;white-space:nowrap}
.shooting{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:0}
.shooting span{position:absolute;width:150px;height:2px;border-radius:2px;opacity:0;transform:rotate(-35deg);transform-origin:left center;
  background:linear-gradient(90deg,rgba(255,246,214,.9),rgba(255,255,255,0))}
.shooting span::after{content:"";position:absolute;left:-2px;top:-2px;width:6px;height:6px;border-radius:50%;background:#fff;box-shadow:0 0 10px 3px rgba(255,240,200,.85)}
@media (prefers-reduced-motion:no-preference){.shooting span{animation:shoot var(--t) linear var(--d) infinite}}
@keyframes shoot{0%{opacity:0;transform:rotate(-35deg) translateX(0)}1%{opacity:1}7%{opacity:1}10%{opacity:0;transform:rotate(-35deg) translateX(-420px)}100%{opacity:0;transform:rotate(-35deg) translateX(-420px)}}
.band .wrap.hero{position:relative;z-index:1}
.festival .fest-inner{z-index:1}
.festival .shooting span{width:110px}
.hold-note{margin:4px 0 10px;padding:8px 12px;border-radius:10px;background:var(--geru-soft);color:var(--ink);font-size:14px;font-weight:600}
/* ---- cinematic touch: film grain, vignette, drifting light, widescreen opening, focus-pull headings, slow zoom ---- */
.cine-grain{position:fixed;inset:-50%;z-index:9998;pointer-events:none;opacity:.055;mix-blend-mode:overlay;
  background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .9 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")}
.cine-vignette{position:absolute;inset:0;pointer-events:none;z-index:0;background:radial-gradient(ellipse 120% 90% at 50% 40%,transparent 55%,rgba(0,0,0,.32) 100%)}
.cine-leak{position:absolute;pointer-events:none;z-index:0;width:70vmax;height:70vmax;left:-20vmax;top:-30vmax;border-radius:50%;
  background:radial-gradient(circle,rgba(255,196,120,.30),rgba(255,140,90,.12) 40%,transparent 70%);mix-blend-mode:screen;filter:blur(10px)}
.cine-bars{position:fixed;inset:0;z-index:9999;pointer-events:none}
.cine-bars::before,.cine-bars::after{content:"";position:absolute;left:0;right:0;height:12vh;background:#0c0806}
.cine-bars::before{top:0}.cine-bars::after{bottom:0}
.block-head h2.cine-in{opacity:1;filter:none;transform:none}
@media (prefers-reduced-motion:no-preference){
  .cine-grain{animation:grain 1.2s steps(6) infinite}
  @keyframes grain{0%{transform:translate(0,0)}20%{transform:translate(-4%,3%)}40%{transform:translate(3%,-5%)}60%{transform:translate(-2%,4%)}80%{transform:translate(5%,2%)}100%{transform:translate(0,0)}}
  .cine-leak{animation:leak 22s ease-in-out infinite alternate}
  @keyframes leak{0%{transform:translate(0,0) scale(1);opacity:.7}50%{transform:translate(45vw,12vh) scale(1.15);opacity:1}100%{transform:translate(85vw,-4vh) scale(.95);opacity:.6}}
  .cine-bars::before{animation:barUp 1.3s cubic-bezier(.7,0,.2,1) .35s forwards}
  .cine-bars::after{animation:barDown 1.3s cubic-bezier(.7,0,.2,1) .35s forwards}
  @keyframes barUp{to{transform:translateY(-100%)}}@keyframes barDown{to{transform:translateY(100%)}}
  .block-head h2.cine-pre{opacity:0;filter:blur(8px);transform:translateY(14px) scale(.985);transition:opacity 1s ease,filter 1.1s ease,transform 1.1s cubic-bezier(.2,.7,.2,1)}
  .block-head h2.cine-pre.cine-in{opacity:1;filter:none;transform:none}
  .art-frame img.cine-zoom,.g-item img.cine-zoom{animation:kenburns 14s ease-in-out infinite alternate}
  @keyframes kenburns{from{transform:scale(1) translate(0,0)}to{transform:scale(1.07) translate(-1.5%,-1%)}}
}
@media (prefers-reduced-motion:reduce){.cine-bars{display:none}}
/* ---- 3D: cards tilt toward the pointer with a moving glare, the hero has depth layers, buttons have a pressable edge ---- */
.tilt3d{position:relative;transform-style:preserve-3d;will-change:transform}
.tilt3d::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;transition:opacity .3s;
  background:radial-gradient(circle at var(--gx,50%) var(--gy,50%),rgba(255,255,255,.35),rgba(255,255,255,0) 55%);mix-blend-mode:soft-light}
.tilt3d.tilting::after{opacity:1}
@media (prefers-reduced-motion:no-preference) and (hover:hover) and (pointer:fine){
  .card.tilt3d{transition:transform .25s ease,box-shadow .25s ease,border-color .15s}
  body .card.tilt3d.tilting{transform:perspective(900px) translateY(-6px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg)) scale(1.015);box-shadow:0 22px 44px -18px rgba(40,10,0,.45);transition:transform .08s linear,box-shadow .25s ease}
  .ticket.tilt3d{transition:transform .35s ease}
  .ticket.tilt3d.tilting{transform:perspective(1000px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg)) rotate(1.5deg) scale(1.02);transition:transform .08s linear}
  .band .mandala,.band .ticket,.band .hero-id{transition:translate .6s cubic-bezier(.2,.7,.2,1)}
  .band .mandala{translate:calc(var(--px,0) * -26px) calc(var(--py,0) * -18px)}
  .band .ticket{translate:calc(var(--px,0) * 14px) calc(var(--py,0) * 10px)}
  .band .hero-id{translate:calc(var(--px,0) * 6px) calc(var(--py,0) * 4px)}
}
.btn-primary,.btn-onband,.fest-cta{box-shadow:0 3px 0 rgba(0,0,0,.18),0 10px 20px -10px rgba(0,0,0,.45)}
@media (prefers-reduced-motion:no-preference){
  .btn-primary,.btn-onband,.fest-cta{transition:transform .12s ease,box-shadow .12s ease,filter .15s}
  .btn-primary:hover,.btn-onband:hover,.fest-cta:hover{transform:translateY(-2px);box-shadow:0 5px 0 rgba(0,0,0,.18),0 14px 24px -10px rgba(0,0,0,.45)}
  .btn-primary:active,.btn-onband:active,.fest-cta:active{transform:translateY(2px);box-shadow:0 1px 0 rgba(0,0,0,.18),0 6px 12px -8px rgba(0,0,0,.4)}
}
.price .incl{display:block;margin-top:6px;font-size:12.5px;font-weight:600;line-height:1.35;color:var(--deodar,#2f5240)}
.price .incl::before{content:'✓ ';font-weight:800}
.price .offer{display:table;margin:6px 0 0;vertical-align:middle;background:#c0392b;color:#fff;font-size:11px;font-weight:800;letter-spacing:.02em;border-radius:99px;padding:2px 8px}
.wsd-btns{display:flex;gap:8px;flex-wrap:wrap}
.wsd-cal{font-size:14px;color:var(--muted);align-self:flex-start;margin-top:-4px}
@media (max-width:480px){.wsd-facts{grid-template-columns:1fr}.wsd-btns{width:100%}.wsd-btns .btn{flex:1;justify-content:center;padding-inline:10px;white-space:nowrap}.wsd-btns .wsd-close{flex:0 0 auto}}
.wsd-close{color:var(--geru);border-color:color-mix(in srgb,var(--geru) 45%,transparent);font-weight:700}
.wsd-close:hover{background:var(--geru-soft)}
/* wider screens (laptops, and phones in "desktop site" mode, which shrink the whole page): a big, readable popup */
@media (min-width:700px){
.wsd{margin:auto}   /* centred vertically, but still scrolls from the top when taller than the screen */
.wsd{max-width:min(860px,92vw)}
.wsd-top{height:190px;padding:0 32px 20px}.wsd-top .deva{font-size:34px}
.wsd-motif{width:440px;height:440px;right:-80px;top:-140px}
.wsd-photo img{max-height:380px}
.wsd-x{width:48px;height:48px;font-size:30px;top:16px;right:16px}
.wsd-body{padding:28px 32px 30px;gap:20px}
.wsd-body .when{gap:16px}
.wsd-body .datebox{width:72px;padding:9px 0}.wsd-body .datebox b{font-size:30px}.wsd-body .datebox span{font-size:15px}
.wsd-body .cat{font-size:15px}
.wsd-body h2{font-size:36px}
.wsd-facts{font-size:19px;gap:12px 24px}
.wsd-desc{font-size:21px}
.wsd-inc{padding:18px 22px}.wsd-inc b{font-size:15px}.wsd-inc ul{font-size:19px}
.wsd .seats{font-size:16px}.wsd .meter{height:8px}
.wsd-foot{margin:0 -32px -30px;padding:18px 32px 20px}.wsd-foot .price{font-size:34px}.wsd-foot .price small{font-size:16px}
.wsd-btns .btn{font-size:18px;padding:14px 24px}
.wsd-cal{font-size:17px}
}
@media (max-height:760px){.wsd-top{height:96px;padding-bottom:14px}.wsd-top .deva{font-size:22px}.wsd-photo img{max-height:200px}}   /* short screens: smaller banner, more room for details */
@media (prefers-reduced-motion:no-preference){.wsd{animation:wsd-in .22s ease both}@keyframes wsd-in{from{opacity:0;transform:translateY(14px) scale(.98)}to{opacity:1;transform:none}}}
`; document.head.appendChild(st); })();

/* ------------------------------------------------------------ gallery */
function gallerySection(){
  if (!S.gallery.length) return null;
  return el('section',{class:'block',id:'gallery'},
    el('div',{class:'block-head'}, el('div',null, el('h2',null,t('gallery_h')), el('p',{class:'desc'},t('gallery_sub')))),
    el('div',{class:'gallery'}, S.gallery.map((g,i) => el('button',{type:'button',class:'g-item',onclick:()=>openLightbox(i, S.gallery),'aria-label':cleanCaption(g.caption)||'Photo'},
      driveImg(g.thumb,{alt:cleanCaption(g.caption),loading:'lazy'}), g.caption ? el('span',null,cleanCaption(g.caption)) : null))));
}

/* Google Drive images: if one address fails (new upload, Drive still processing), try the others. */
function driveImg(src, attrs){
  const m = String(src||'').match(/[?&]id=([\w-]{20,})/), id = m && m[1];
  const w = (String(src).match(/sz=w(\d+)/)||[])[1] || '1200';
  const tries = id ? [`https://lh3.googleusercontent.com/d/${id}=w${w}`, `https://drive.google.com/uc?export=view&id=${id}`] : [];
  const img = el('img',{...attrs, src, referrerpolicy:'no-referrer'});
  img.addEventListener('error', () => { const next = tries.shift(); if (next) img.src = next; else img.classList.add('img-failed'); });
  return img;
}
function openLightbox(i, list = S.gallery, isArt = false){
  const g = list[i]; if (!g) return;
  const hi = S.lang==='hi', n = list.length;
  const go = d => openLightbox((i + d + n) % n, list, isArt);
  const info = isArt ? artInfo(g.caption) : {title:cleanCaption(g.caption), price:'', detail:''};
  const sold = isArt && /^(sold|बिक गया)$/i.test(info.price);
  const ask = isArt && !sold ? waLink(`Hi ${studioName()}! I love the artwork "${info.title || 'from your gallery'}". Is it available? ${g.full}`) : null;
  const stage = el('div',{class:'lb-stage'},
    driveImg(g.full,{alt:info.title||''}),
    n > 1 ? el('button',{type:'button',class:'lb-nav lb-prev',onclick:()=>go(-1),'aria-label':'Previous'},'‹') : null,
    n > 1 ? el('button',{type:'button',class:'lb-nav lb-next',onclick:()=>go(1),'aria-label':'Next'},'›') : null,
    el('button',{type:'button',class:'lb-x',onclick:closeModal,'aria-label':t('close')},'×'));
  let x0 = null;
  stage.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, {passive:true});
  stage.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 45 && n > 1) go(dx < 0 ? 1 : -1); }, {passive:true});
  openModal(el('div',{class:'lightbox lb-v2',role:'dialog','aria-modal':'true','data-lb':'1'},
    stage,
    el('div',{class:'lb-info'},
      el('div',{class:'lb-text'},
        el('div',{class:'lb-count'}, `${i+1} / ${n}`),
        info.title ? el('h3',null,info.title) : null,
        info.detail ? el('p',null,info.detail) : null),
      el('div',{class:'lb-side'},
        info.price ? el('span',{class:'art-price'+(sold?' is-sold':'')}, info.price) : null,
        el('div',{class:'actions'},
          ask ? el('a',{class:'btn btn-primary btn-sm',href:ask,target:'_blank',rel:'noopener'}, info.price ? (hi?'खरीदने के लिए पूछें':'Ask to buy') : (hi?'इसके बारे में पूछें':'Ask about this piece')) : null,
          isArt && commissionsOpen() ? el('button',{type:'button',class:'btn btn-ghost btn-sm',onclick:()=>openCommission(info.title)}, hi?'ऐसी ही बनवाएँ':'Make one like this') : null)))), 'wide lb-overlay');
  lbGo = n > 1 ? go : null;
}
let lbGo = null;
document.addEventListener('keydown', e => {
  if (!lbGo || !document.querySelector('[data-lb]')) return;
  if (e.key === 'ArrowRight') lbGo(1); else if (e.key === 'ArrowLeft') lbGo(-1);
});

/* ----------------------------------------------- artist's own artwork */
function igHandle(){ const v = String(S.settings.instagram||'').trim(); if (!v) return ''; const m = v.match(/instagram\.com\/([A-Za-z0-9._]+)/i); return '@' + (m ? m[1] : v.replace(/^@/,'')); }
function igUrl(){ const h = igHandle(); return h ? 'https://www.instagram.com/' + h.slice(1) + '/' : ''; }
function fbUrl(){ const v = String(S.settings.facebook || CFG.FACEBOOK || '').trim(); if (!v) return ''; return /^https:\/\/(www\.|m\.)?facebook\.com\//i.test(v) ? v : 'https://www.facebook.com/' + v.replace(/^@/,'').replace(/^\/+|\/+$/g,'') + '/'; }
function fbIcon(){ return el('span',{class:'ig-icon','aria-hidden':'true',html:'<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H7.9v3h2.6V21h3z"/></svg>'}); }
function igIcon(){ return el('span',{class:'ig-icon','aria-hidden':'true',html:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/></svg>'}); }
/* Caption from the Drive file description or name, e.g. "Monsoon Aipan · Acrylic on canvas · ₹4,500" */
function cleanCaption(t){
  return String(t||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/[\u200e\u200f\u202a-\u202e]/g,'').replace(/\s+/g,' ').trim();
}
function artInfo(caption){
  const parts = cleanCaption(caption).split(/\s*[·|]\s*/).filter(Boolean);
  const pi = parts.findIndex(x => /₹|rs\.?\s*\d|^sold$/i.test(x));
  const price = pi >= 0 ? parts.splice(pi,1)[0].replace(/^rs\.?\s*/i,'₹').replace(/₹\s*(\d{4,})(?![\d,])/g, (m, n) => inr(n)) : '';   // ₹2999 → ₹2,999
  // keep sizes such as "30 × 20 in" or "10 in diameter" on one line
  const detail = parts.slice(1).join(' · ').replace(/(\d)\s+in\b/g, '$1 inches').replace(/(\d)\s*[×x]\s*(\d)/g, '$1\u00a0×\u00a0$2').replace(/(\d)\s+(inches|inch|cm)\b/g, '$1\u00a0$2');
  return { title: parts[0] || '', detail, price: /^sold$/i.test(price) ? (S.lang==='hi'?'बिक गया':'Sold') : price };
}
/* Groups artwork by words in its title, so no extra sheet column is needed. */
const ART_KINDS = [
  {key:'folk',  en:'Aipan & folk',   hi:'ऐपण और लोक कला', re:/aipan|ऐपण|plate|warli|tribal|mughal|madhubani|gond|folk|mandala|kumaon|pichwai|lippan/i},
  {key:'decor', en:'Bottles & décor', hi:'बोतल और सजावट', re:/bottle|vase|jar|name ?plate|nameplate|mask|decor|lamp|diya|tray|box|coaster|frame|kettle/i},
  {key:'candle',en:'Candles',        hi:'कैंडल',          re:/candle|wax/i},
  {key:'paint', en:'Paintings',      hi:'पेंटिंग',        re:/./}
];
function artKind(title){ return (ART_KINDS.find(k => k.re.test(title||'')) || ART_KINDS[3]).key; }
let artFilter = 'all', artOpen = false;   // the full grid starts folded; the round carousel is the first look
function artworkSection(){
  const ig = igUrl(), artist = S.settings.artistName || '', hi = S.lang==='hi';
  if (!S.artworks.length && !ig) return null;
  const head = el('div',{class:'block-head art-head'},
    el('div',null,
      el('div',{class:'eyebrow',style:'color:var(--geru);opacity:1'}, hi?'गैलरी':'Gallery'),
      el('h2',null, artist ? (hi ? `${artist} की कलाकृतियाँ` : `Artwork by ${artist}`) : (hi?'हमारी कलाकृतियाँ':'Our artwork')),
      el('p',{class:'desc'}, hi?'पेंटिंग, ऐपण, कैंडल और हस्तनिर्मित कृतियाँ। किसी भी तस्वीर पर टैप करके बड़ा देखें या खरीदने के लिए पूछें।':'Paintings, Aipan, candles and handmade pieces. Tap any piece to see it large or ask about buying it.')),
    ig ? el('a',{class:'btn btn-ghost ig-btn',href:ig,target:'_blank',rel:'noopener'}, igIcon(), ' ', igHandle()) : null);
  if (!S.artworks.length) return el('section',{class:'block',id:'artwork'}, head,
    el('a',{class:'ig-strip',href:ig,target:'_blank',rel:'noopener'}, igIcon(), el('span',null, hi?'नई कलाकृतियाँ और कार्यशालाओं की झलक Instagram पर देखें':'See the latest artwork and workshop moments on Instagram'), el('b',null,'→')));

  const items = S.artworks.map((g,i) => { const a = artInfo(g.caption); return {g, i, a, kind: artKind(a.title + ' ' + a.detail)}; });
  const kinds = ART_KINDS.filter(k => items.some(x => x.kind === k.key));
  if (!kinds.some(k => k.key === artFilter)) artFilter = 'all';
  const grid = el('div',{class:'art-grid'});
  const chips = kinds.length > 1 ? el('div',{class:'art-filters',role:'group','aria-label':hi?'कलाकृति का प्रकार':'Type of artwork'},
    [{key:'all', en:'All', hi:'सभी'}, ...kinds].map(k => el('button',{type:'button',class:'chip art-chip','aria-pressed':String(artFilter===k.key),
      onclick:e => { artFilter = k.key; e.currentTarget.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b===e.currentTarget))); fill(); }},
      hi ? k.hi : k.en, el('small',null, String(k.key==='all' ? items.length : items.filter(x => x.kind===k.key).length))))) : null;

  function fill(){
    const shown = items.filter(x => artFilter==='all' || x.kind===artFilter);
    const list = shown.map(x => x.g);
    grid.replaceChildren(...shown.map((x, j) => {
      const a = x.a, sold = /^(sold|बिक गया)$/i.test(a.price);
      return el('button',{type:'button',class:'art-item'+(sold?' is-sold':''),style:`--d:${Math.min(j,8)*60}ms`,onclick:()=>openLightbox(j, list, true),'aria-label':a.title||'Artwork'},
        el('span',{class:'art-frame'}, driveImg(x.g.thumb,{alt:a.title||'',loading:'lazy'}),
          sold ? el('span',{class:'art-ribbon'}, a.price) : null,
          el('span',{class:'art-zoom','aria-hidden':'true',html:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5M11 8v6M8 11h6"/></svg>'})),
        (a.title || a.price) ? el('span',{class:'art-label'},
          el('span',{class:'art-name'}, el('b',null,a.title), a.detail ? el('small',null,a.detail) : null),
          a.price && !sold ? el('span',{class:'art-price'},a.price) : null) : null);
    }));
    revealArt(grid);
  }
  fill();
  // grid stays in the page while folded: the round carousel reads its pieces and "View" opens them
  const n = items.length;
  const toggle = el('button',{type:'button',class:'art-toggle','aria-expanded':String(artOpen)});
  const label = () => { toggle.setAttribute('aria-expanded', String(artOpen)); toggle.replaceChildren(
    el('span',null, artOpen ? (hi?'कम दिखाएँ':'Show less') : (hi?`सभी ${n} कृतियाँ देखें`:`Show all ${n} pieces`)), el('span',{class:'art-toggle-chev','aria-hidden':'true'}, artOpen ? '▴' : '▾')); };
  label();
  toggle.addEventListener('click', () => {
    artOpen = !artOpen; sec.classList.toggle('art-closed', !artOpen); label();
    if (artOpen) revealArt(grid); else { const r = sec.getBoundingClientRect(); if (r.top < 0) toggle.scrollIntoView({block:'center'}); }
  });
  const sec = el('section',{class:'block art-block'+(artOpen?'':' art-closed'),id:'artwork'}, head, el('div',{class:'art-toggle-wrap'}, toggle), chips, grid,
    ig ? el('a',{class:'ig-strip',href:ig,target:'_blank',rel:'noopener',style:'margin-top:20px'}, igIcon(), el('span',null, hi?`और कलाकृतियाँ ${igHandle()} पर`:`More work and behind-the-scenes on ${igHandle()}`), el('b',null,'→')) : null);
  return sec;
}
function revealArt(root){
  const cards = root.querySelectorAll('.art-item');
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) { cards.forEach(c => c.classList.add('in')); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {rootMargin:'0px 0px -40px 0px'});
  cards.forEach(c => io.observe(c));
}
/* gallery styles (kept here so only app.js needs updating) */
(function(){ if (document.getElementById('art-css')) return; const st = document.createElement('style'); st.id = 'art-css'; st.textContent = `
.art-block{position:relative}
.ig-strip span{text-align:left}
.art-block::before{content:"";position:absolute;inset:-8px -4px auto;height:6px;border-radius:6px;opacity:.55;background:radial-gradient(circle,var(--geru) 1.6px,transparent 2.2px) 0 50%/14px 6px repeat-x}
.art-filters{display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 18px}
.art-chip{display:inline-flex;align-items:center;gap:7px}
.art-chip small{font-size:11px;font-weight:700;opacity:.7;background:rgba(0,0,0,.06);border-radius:99px;padding:1px 7px}
.art-chip[aria-pressed="true"] small{background:rgba(155,58,34,.14);opacity:1}
.art-grid{columns:3 250px;column-gap:20px}
.art-item{display:block;width:100%;break-inside:avoid;margin:0 0 22px;padding:10px 10px 0;border:1px solid var(--line);border-radius:6px;background:var(--surface);cursor:zoom-in;text-align:left;color:var(--ink);font:inherit;
  box-shadow:0 1px 2px rgba(40,20,10,.05),0 10px 24px -12px rgba(60,30,10,.28);transition:transform .35s ease,box-shadow .35s ease,opacity .6s ease;transition-delay:0s,0s,var(--d,0ms)}
.art-item:not(.in){opacity:0;transform:translateY(14px)}
.art-item.in:hover{transform:translateY(-4px);box-shadow:0 2px 4px rgba(40,20,10,.06),0 18px 34px -14px rgba(60,30,10,.4)}
.art-item:focus-visible{outline:3px solid var(--geru);outline-offset:3px}
.art-frame{position:relative;display:block;overflow:hidden;border-radius:2px;background:#efe9e1;box-shadow:inset 0 0 0 1px rgba(0,0,0,.06)}
.art-frame img{display:block;width:100%;height:auto;transition:transform .7s ease}
.art-item:hover .art-frame img{transform:scale(1.04)}
.art-zoom{position:absolute;right:10px;top:10px;width:32px;height:32px;display:grid;place-items:center;border-radius:99px;background:rgba(255,250,242,.92);color:var(--geru);opacity:0;transform:scale(.8);transition:.25s}
.art-item:hover .art-zoom,.art-item:focus-visible .art-zoom{opacity:1;transform:none}
.art-ribbon{position:absolute;left:10px;top:10px;background:var(--ink);color:var(--paper);font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;padding:4px 9px;border-radius:3px}
.art-item.is-sold .art-frame img{filter:saturate(.85)}
.art-label{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding:12px 4px 13px}
.art-name{min-width:0}
.art-name b{display:block;font-family:var(--display);font-size:16px;font-weight:600;line-height:1.25}
.art-name small{display:block;font-size:12.5px;color:var(--muted);margin-top:3px}
.art-price{flex:none;background:var(--geru-soft);color:var(--geru);font-weight:800;font-size:13px;border-radius:99px;padding:4px 11px;white-space:nowrap}
.art-price.is-sold{background:var(--ink);color:var(--paper)}
@media (max-width:720px){
  .art-grid{columns:2;column-gap:12px}
  .art-item{padding:6px 6px 0;margin-bottom:12px}
  .art-label{flex-direction:column;gap:6px;padding:9px 2px 10px}
  .art-name b{font-size:14px}
  .art-name small{font-size:11.5px}
  .art-price{font-size:12px;padding:3px 9px}
  .art-filters{flex-wrap:nowrap;overflow-x:auto;margin-inline:-16px;padding:2px 16px 4px;scrollbar-width:none}
  .art-filters::-webkit-scrollbar{display:none}
  .art-chip{flex:none}
}
.overlay.lb-overlay{background:rgba(14,10,8,.88)}
.lightbox.lb-v2{background:var(--surface);border-radius:14px;overflow:hidden;max-width:960px}
.lb-stage{position:relative;background:#0f0c0a;display:grid;place-items:center;touch-action:pan-y}
.lightbox.lb-v2 .lb-stage img{display:block;max-width:100%;width:auto;max-height:76vh;object-fit:contain;margin:0 auto;background:transparent}
.lb-nav,.lb-x{position:absolute;border:0;cursor:pointer;display:grid;place-items:center;color:#fff;background:rgba(20,14,10,.42);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);transition:background .2s}
.lb-nav:hover,.lb-x:hover{background:rgba(20,14,10,.62)}
.lb-nav{top:50%;transform:translateY(-50%);width:44px;height:44px;border-radius:99px;font-size:28px;line-height:1;padding-bottom:3px}
.lb-prev{left:12px}.lb-next{right:12px}
.lb-x{right:12px;top:12px;width:38px;height:38px;border-radius:99px;font-size:24px;line-height:1;padding-bottom:2px}
.lb-info{display:flex;justify-content:space-between;align-items:flex-end;gap:14px 20px;padding:16px 20px 18px;flex-wrap:wrap}
.lb-text{min-width:0;flex:1 1 240px}
.lb-count{font-size:12px;font-weight:700;letter-spacing:.06em;color:var(--muted)}
.lb-text h3{font-family:var(--display);font-size:21px;font-weight:600;margin:2px 0 0;line-height:1.25}
.lb-text p{margin:4px 0 0;color:var(--muted);font-size:14px}
.lb-side{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.lb-side .actions{display:flex;gap:8px;flex-wrap:wrap}
@media (max-width:720px){
  .lb-nav{width:38px;height:38px;font-size:24px}
  .lb-prev{left:6px}.lb-next{right:6px}
  .lb-info{padding:14px 16px 16px}
  .lb-text h3{font-size:18px}
}
@media (prefers-reduced-motion: reduce){.art-item,.art-frame img,.art-zoom{transition:none}.art-item:not(.in){opacity:1;transform:none}}
`; document.head.append(st); })();

/* styles for the commission section (kept here so only app.js needs updating) */
(function(){ if (document.getElementById('cm-css')) return; const st = document.createElement('style'); st.id = 'cm-css'; st.textContent = `.commission{position:relative;overflow:hidden;background:#2f5240;color:#fff;border-radius:24px;padding:clamp(22px,4vw,40px)}
.commission .cm-motif{position:absolute;width:min(460px,70vw);aspect-ratio:1;right:-120px;top:-90px;color:#fff;opacity:.13;pointer-events:none}
.commission .cm-motif svg{width:100%;height:100%}
.commission .cm-body{position:relative;max-width:720px}
.commission .eyebrow{color:#fff;opacity:.8}
.commission h2{color:#fff;font-size:clamp(28px,4.4vw,42px);margin:6px 0 10px}
.cm-lede{font-size:16px;line-height:1.55;margin:0 0 20px;opacity:.92;max-width:58ch}
.cm-steps{list-style:none;padding:0;margin:0 0 22px;display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.cm-steps li{display:flex;gap:10px;align-items:flex-start;background:rgba(255,255,255,.1);border-radius:14px;padding:12px 14px}
.cm-steps b{display:block;font-size:14.5px}.cm-steps small{display:block;opacity:.85;font-size:13px;line-height:1.4;margin-top:2px}
.cm-n{flex:none;width:26px;height:26px;border-radius:50%;background:#fff;color:#2f5240;font-weight:800;display:grid;place-items:center;font-size:13px}
.cm-btn{background:#fff;color:#2f5240;border-color:#fff;font-weight:700}
.cm-btn:hover{background:#f3efe9}
.cm-file{margin-top:6px;font:inherit;font-size:13.5px}
.cm-prev{display:flex;gap:10px;align-items:center;margin-top:8px;font-size:13px;color:var(--muted)}
.cm-prev img{width:84px;height:84px;object-fit:cover;border-radius:10px;border:1px solid var(--line)}
.cm-done{text-align:center;padding:10px 4px}
.cm-done .cm-tick{width:56px;height:56px;border-radius:50%;background:#2f5240;color:#fff;font-size:28px;display:grid;place-items:center;margin:0 auto 12px}
.cm-done .modal-foot{justify-content:center}
@media (max-width:640px){.cm-steps{grid-template-columns:1fr}}
`; document.head.append(st); })();

(function(){ if (document.getElementById('upi-css')) return; const st = document.createElement('style'); st.id='upi-css'; st.textContent = `.upi-scan{display:flex;gap:14px;align-items:center;padding:12px 0;border-top:1px solid var(--line)}.upi-scan .qr-box{flex:none;background:#fff;border-radius:12px;padding:6px;border:1px solid var(--line)}.upi-scan b{display:block;font-size:15px}.upi-scan small{display:block;margin:4px 0 8px;line-height:1.4}.upi-open{display:none}@media (hover:none) and (pointer:coarse){.upi-open{display:inline-flex}}`; document.head.append(st); })();
/* ------------------------------------------- "Paint something for me" */
function commissionsOpen(){ return !/^(no|off|false|0)$/i.test(String(S.settings.commissions||'yes').trim()); }
const CM = {
  what: [['Canvas painting','कैनवास पेंटिंग'],['Texture art','टेक्सचर आर्ट'],['Hand-painted plate','हाथ से पेंट की गई प्लेट'],['Folk art (Aipan, Warli…)','लोक कला (ऐपण, वारली…)'],['Candles / gift set','मोमबत्ती / गिफ्ट सेट'],['Something else','कुछ और']],
  size: [['Not sure yet','अभी तय नहीं'],['Small (up to 12 in)','छोटा (12 इंच तक)'],['Medium (16–20 in)','मध्यम (16–20 इंच)'],['Large (24 in or more)','बड़ा (24 इंच या ज़्यादा)'],['A set of pieces','कई कृतियों का सेट']],
  budget: [['Not sure yet','अभी तय नहीं'],['Under ₹2,000','₹2,000 से कम'],['₹2,000–5,000','₹2,000–5,000'],['₹5,000–10,000','₹5,000–10,000'],['₹10,000+','₹10,000+']],
};
const cmOpt = list => list.map(([en,hi]) => el('option',{value:en}, S.lang==='hi'?hi:en));
function commissionSection(){
  if (!commissionsOpen()) return null;
  const hi = S.lang==='hi', note = String(S.settings.commissionNote||'').trim();
  const steps = hi ? [['1','अपना आइडिया बताइए','रंग, साइज़, मौका और एक रेफ़रेंस फ़ोटो।'],['2','कोटेशन पाइए','2 दिन में WhatsApp पर दाम और समय।'],['3','आपकी कलाकृति','स्केच मंज़ूर होते ही हम बनाना शुरू करते हैं।']]
                 : [['1','Share your idea','Colours, size, occasion and a reference photo.'],['2','Get a quote','A price and timeline on WhatsApp within 2 days.'],['3','Your own artwork','Painting starts once you approve the sketch.']];
  return el('section',{class:'block commission',id:'commission'},
    el('div',{class:'cm-motif','aria-hidden':'true',html:motif('aipan')}),
    el('div',{class:'cm-body'},
      el('div',{class:'eyebrow'}, hi?'कस्टम कलाकृति':'Custom artwork'),
      el('h2',null, hi?'मेरे लिए कुछ पेंट कीजिए':'Paint something for me'),
      el('p',{class:'cm-lede'}, note || (hi ? 'आपके घर, आपके रंग, आपकी कहानी। पेंटिंग, टेक्सचर आर्ट, ऐपण, प्लेट्स या गिफ्ट। शादी, गृहप्रवेश या किसी अपने के लिए।'
        : 'Your walls, your colours, your story. A painting, texture art, Aipan, a plate or a gift, made by hand for a new home, a wedding or someone you love.')),
      el('ol',{class:'cm-steps'}, steps.map(([n,h,d]) => el('li',null, el('span',{class:'cm-n'},n), el('div',null, el('b',null,h), el('small',null,d))))),
      el('div',{class:'actions',style:'justify-content:flex-start'}, el('button',{type:'button',class:'btn cm-btn',onclick:()=>openCommission()}, hi?'अपना आइडिया भेजें':'Tell us your idea'))));
}
function shrinkImage(file, max = 1400){
  return new Promise((resolve, reject) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width*k); c.height = Math.round(img.height*k);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(img,0,0,c.width,c.height);
      URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', 0.82)); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('img')); };
    img.src = url;
  });
}
function openCommission(similarTo){
  const hi = S.lang==='hi', c = loadContact();
  const name = el('input',{autocomplete:'name',value:c.name||''}), phone = el('input',{inputmode:'tel',autocomplete:'tel',value:c.phone||'',placeholder:'10-digit mobile'});
  const email = el('input',{type:'email',autocomplete:'email',value:c.email||'',placeholder:'you@example.com'});
  const what = el('select',null, cmOpt(CM.what)), size = el('select',null, cmOpt(CM.size)), budget = el('select',null, cmOpt(CM.budget));
  const by = el('input',{type:'date',min:new Date().toISOString().slice(0,10)}), occasion = el('input',{placeholder: hi?'जैसे गृहप्रवेश, सालगिरह, ऑफ़िस':'e.g. new home, anniversary, office lobby'});
  const idea = el('textarea',{rows:4,placeholder: hi?'क्या बनवाना है? रंग, थीम, कमरा, किसके लिए…':'What would you like? Colours, theme, the room it’s for, who it’s for…'});
  if (similarTo) idea.value = (hi?'इस जैसी कृति: ':'Something like “') + similarTo + (hi?'':'”') + '. ';
  const fileIn = el('input',{type:'file',accept:'image/*',class:'cm-file'}), prev = el('div',{class:'cm-prev'});
  let photo = '';
  fileIn.addEventListener('change', async () => { photo = ''; prev.replaceChildren(); const f = fileIn.files && fileIn.files[0]; if (!f) return;
    prev.textContent = hi?'फ़ोटो तैयार हो रही है…':'Preparing photo…';
    try { photo = await shrinkImage(f); prev.replaceChildren(el('img',{src:photo,alt:''}), el('button',{type:'button',class:'btn btn-ghost btn-sm',onclick:()=>{photo='';fileIn.value='';prev.replaceChildren();}}, hi?'हटाएँ':'Remove')); }
    catch { prev.textContent = hi?'यह फ़ोटो नहीं खुली। कोई और फ़ोटो चुनें।':'That photo couldn’t be opened. Try another one.'; } });
  const hp = honeypot(), err = el('div',{class:'err',role:'alert'});
  const send = el('button',{type:'submit',class:'btn btn-primary'}, hi?'आइडिया भेजें':'Send my idea');
  const body = el('div');
  const done = (id) => body.replaceChildren(el('div',{class:'cm-done'},
      el('div',{class:'cm-tick','aria-hidden':'true'},'✓'), el('h2',null, hi?'आपका आइडिया मिल गया!':'Your idea is with us!'),
      el('p',{class:'desc'}, hi?`${S.settings.artistName||'हम'} 2 दिन में WhatsApp पर दाम और समय के साथ संपर्क करेंगे।`:`${S.settings.artistName||'The studio'} will WhatsApp you within 2 days with a price and timeline.`),
      id ? el('p',{class:'meta'}, (hi?'रेफ़रेंस: ':'Reference: '), el('b',null,id)) : null,
      el('div',{class:'modal-foot'}, el('button',{type:'button',class:'btn btn-primary',onclick:closeModal}, t('close')))));
  body.append(el('div',{class:'eyebrow',style:'color:var(--geru)'}, hi?'कस्टम कलाकृति':'Custom artwork'),
    el('h2',null, hi?'मेरे लिए कुछ पेंट कीजिए':'Paint something for me'),
    el('p',{class:'desc'}, hi?'जितना हो सके बताइए। अभी तय नहीं है तो भी ठीक है, हम मिलकर तय करेंगे।':'Tell us as much as you can. Not sure yet? That’s fine, we’ll work it out together.'),
    el('form',{novalidate:true,onsubmit:async e=>{ e.preventDefault(); err.textContent='';
      if (!validPerson(name, phone, err)) return;
      if (idea.value.trim().length < 5 && !photo) { err.textContent = hi?'अपने आइडिया के बारे में थोड़ा लिखें या एक फ़ोटो जोड़ें।':'Please describe your idea or add a reference photo.'; idea.focus(); return; }
      saveContact({name:name.value.trim(), phone:phone.value.trim(), email:email.value.trim()});
      const d = {name:name.value.trim(), phone:phone.value.trim(), email:email.value.trim(), what:what.value, size:size.value, budget:budget.value, by:by.value, occasion:occasion.value.trim(), idea:idea.value.trim(), photo, website:hp.value};
      if (!API) { const l = waLink(`Hi ${studioName()}! I'd like a custom piece.\nWhat: ${d.what}\nSize: ${d.size}\nBudget: ${d.budget}${d.by?'\nNeeded by: '+d.by:''}${d.occasion?'\nOccasion: '+d.occasion:''}\n${d.idea}\n— ${d.name}, ${d.phone}`); if (l) window.open(l,'_blank','noopener'); closeModal(); return; }
      send.disabled = true; send.textContent = hi?'भेज रहे हैं…':'Sending…';
      try { const r = await api('commission', d); if (r.ok) { done(r.id); return; } err.textContent = r.message || t('err_generic'); }
      catch { err.textContent = t('err_generic'); }
      send.disabled = false; send.textContent = hi?'आइडिया भेजें':'Send my idea'; }},
      el('div',{class:'form'},
        field(t('name'),name), field(t('mobile'),phone), field('Email', email, true),
        field(hi?'क्या बनवाना है':'What would you like?', what), field(hi?'साइज़':'Size', size),
        field(hi?'बजट':'Budget', budget), field(hi?'कब तक चाहिए':'Needed by', by),
        field(hi?'मौका':'Occasion', occasion, true),
        field(hi?'आपका आइडिया':'Your idea', idea, true),
        el('label',{class:'full'}, hi?'रेफ़रेंस फ़ोटो (वैकल्पिक): दीवार, कमरा या पसंदीदा डिज़ाइन':'Reference photo (optional): your wall, the room, or a design you like', fileIn, prev),
        el('label',{class:'hp'},hp)),
      err, el('div',{class:'modal-foot'}, el('button',{type:'button',class:'btn btn-ghost',onclick:closeModal},t('close')), send)));
  openModal(modal(body));
}

/* ------------------------------------------------------------ reviews */
function reviewsSection(){
  const g = S.settings.googleReviewUrl;
  return el('section',{class:'block',id:'reviews'},
    el('div',{class:'block-head'}, el('h2',null,t('reviews_h')),
      el('div',{class:'actions'}, g ? el('a',{class:'btn btn-ghost',href:g,target:'_blank',rel:'noopener'},t('google_review')) : null,
        el('button',{type:'button',class:'btn btn-primary',onclick:openReview},t('write_review')))),
    S.reviews.length ? el('div',{class:'reviews'}, S.reviews.map(r => el('figure',{class:'review'},
      el('div',{class:'stars','aria-label':`${r.rating} out of 5`}, '★'.repeat(r.rating) + '☆'.repeat(5-r.rating)),
      el('blockquote',null, r.review),
      el('figcaption',null, el('b',null,r.name), r.workshop ? ' · '+r.workshop : '')))) : el('p',{class:'desc'},t('reviews_none')));
}

/* -------------------------------------------------------------- gifts */
function giftSection(){
  const st = S.settings;
  const amounts = voucherList();
  const pp = Number(st.passPrice)||5000, pv = Number(st.passValue)||6000;
  return el('section',{class:'block gifts',id:'gift'},
    el('div',{class:'block-head'}, el('div',null, el('h2',null,t('gift_h')), el('p',{class:'desc'},t('gift_sub')))),
    el('div',{class:'gift-grid'},
      el('div',{class:'gift-card voucher-card'},
        el('div',{class:'gift-motif','aria-hidden':'true',html:motif('aipan')}),
        el('div',{class:'eyebrow'},t('voucher')), el('div',{class:'gift-price'}, t('from'),' ',inr(Math.min(...amounts))),
        el('p',null,t('voucher_d')), el('button',{type:'button',class:'btn btn-onband',onclick:()=>openGift('voucher')},t('buy')))),

    el('p',{class:'gc-get'}, S.lang==='hi'?'भुगतान कर दिया? ':'Already paid? ', el('button',{type:'button',class:'linkbtn',onclick:()=>openGiftCard('')}, S.lang==='hi'?'मेरा गिफ़्ट कार्ड पाएँ →':'Get my gift card →')));
}

/* -------------------------------------------------------------- about */
/* ====================================================== thought for today
 * One quote a day, changing at midnight India time, the same for every visitor that day.
 * Every quote invites the visitor to take part, with a button to do it. Famous quotes are only ones
 * with a known source (noted beside each); the rest are studio sayings.
 * To add one, put a line in this list. hi = Hindi text (studio lines only; famous quotes stay in their words). */
const QUOTES = [   // every line nudges the visitor to take part; go = where its button leads (default: workshops)
  {q:'If you hear a voice within you say “you cannot paint,” then by all means paint, and that voice will be silenced.', by:'Vincent van Gogh', src:'letter to his brother Theo, 1883'},
  {q:'Never painted before? Perfect. That’s exactly who we teach.', hi:'पहले कभी पेंट नहीं किया? बढ़िया। हम ठीक ऐसे ही लोगों को सिखाते हैं।', by:'Rang Pahadi Studio'},
  {q:'Every artist was first an amateur.', by:'Ralph Waldo Emerson', src:'“Progress of Culture”, 1867'},
  {q:'Your first Aipan dot is waiting. Try it right here on your screen.', hi:'आपका पहला ऐपण बिंदु इंतज़ार कर रहा है। यहीं स्क्रीन पर आज़माइए।', by:'Rang Pahadi Studio', go:'aipan'},
  {q:'Everyone can make art. Most people just need a table, good materials and an afternoon.', hi:'हर कोई कला बना सकता है। ज़्यादातर लोगों को बस एक मेज़, अच्छी सामग्री और एक दोपहर चाहिए।', by:'Akanksha Singhal', src:'Rang Pahadi Studio'},
  {q:'To practice any art, no matter how well or badly, is a way to make your soul grow.', by:'Kurt Vonnegut', src:'A Man Without a Country, 2005'},
  {q:'Bring a friend. Leave with two pieces of art and one great afternoon.', hi:'किसी दोस्त को साथ लाइए। दो कलाकृतियाँ और एक यादगार दोपहर लेकर जाइए।', by:'Rang Pahadi Studio'},
  {q:'Have no fear of perfection. You’ll never reach it.', by:'Salvador Dalí', src:'50 Secrets of Magic Craftsmanship, 1948'},
  {q:'Mess is welcome here. We bring the aprons; you bring yourself.', hi:'यहाँ गंदगी का स्वागत है। एप्रन हम लाएँगे, आप बस खुद आइए।', by:'Rang Pahadi Studio'},
  {q:'You can’t use up creativity. The more you use, the more you have.', by:'Maya Angelou'},
  {q:'Feel how raised paint changes a canvas. Try texture art on your screen first.', hi:'उभरे रंग कैनवास को कैसे बदलते हैं, महसूस कीजिए। पहले स्क्रीन पर टेक्सचर आर्ट आज़माइए।', by:'Rang Pahadi Studio', go:'texture'},
  {q:'Nothing is a mistake. There’s no win and no fail. There’s only make.', by:'Corita Kent', src:'rules for her art students'},
  {q:'Kids grow when their hands are busy. Saturdays are for Art Club.', hi:'जब हाथ व्यस्त होते हैं, बच्चे बढ़ते हैं। शनिवार आर्ट क्लब के लिए है।', by:'Rang Pahadi Studio'},
  {q:'Great things are done by a series of small things brought together.', by:'Vincent van Gogh', src:'letter to his brother Theo, 1882'},
  {q:'Make a gift instead of buying one. It’s the one they’ll keep.', hi:'तोहफ़ा खरीदने की जगह बनाइए। वही सबसे ज़्यादा सँभालकर रखा जाएगा।', by:'Rang Pahadi Studio'},
  {q:'We don’t make mistakes, just happy accidents.', by:'Bob Ross', src:'The Joy of Painting'},
  {q:'The hills never hurry, and neither will we. Come make something at your own pace.', hi:'पहाड़ कभी जल्दी में नहीं होते, हम भी नहीं। आइए, अपनी रफ़्तार से कुछ बनाइए।', by:'Rang Pahadi Studio'},
  {q:'Pour a candle this weekend and light up your evenings with something you made.', hi:'इस वीकेंड एक मोमबत्ती बनाइए और अपनी शामें अपने हाथ की रोशनी से सजाइए।', by:'Rang Pahadi Studio'},
  {q:'Dreaming of a painting for your wall? Tell us the idea and we’ll paint it with you in mind.', hi:'दीवार के लिए किसी पेंटिंग का सपना है? आइडिया बताइए, हम आपके लिए बनाएँगे।', by:'Rang Pahadi Studio', go:'paint'},
  {q:'Put the phone down, pick a brush up. One afternoon is enough to begin.', hi:'फ़ोन रखिए, ब्रश उठाइए। शुरुआत के लिए एक दोपहर काफ़ी है।', by:'Rang Pahadi Studio'},
  {q:'One table, one afternoon, one thing you made yourself. Your seat is waiting.', hi:'एक मेज़, एक दोपहर, और अपने हाथ से बनी एक चीज़। आपकी सीट इंतज़ार कर रही है।', by:'Rang Pahadi Studio'},
  {q:'You don’t need talent to start. You need to start to find your talent.', hi:'शुरू करने के लिए हुनर नहीं चाहिए। हुनर ढूँढने के लिए शुरू करना पड़ता है।', by:'Rang Pahadi Studio'},
];
function quoteOfDay(){
  const day = Math.floor((Date.now() + 330 * 60000) / 86400000);   // days since 1970 in India time
  return QUOTES[((day % QUOTES.length) + QUOTES.length) % QUOTES.length];
}
function quoteSection(){
  const q = quoteOfDay(), hi = S.lang==='hi', text = (hi && q.hi) ? q.hi : q.q;
  const today = new Date(Date.now() + 330 * 60000).toLocaleDateString(hi ? 'hi-IN' : 'en-IN', {day:'numeric', month:'long', timeZone:'UTC'});
  const GO = { aipan:['#try-aipan','Try Aipan now','ऐपण अभी आज़माइए'], texture:['#try-texture','Try texture art now','टेक्सचर आर्ट आज़माइए'],
    paint:['#commission','Tell us your idea','अपना आइडिया बताइए'], workshops:['#calendar','See this month’s workshops','इस महीने की कार्यशालाएँ'] };
  const g = GO[(q.go === 'paint' && !commissionsOpen()) ? 'workshops' : (q.go || 'workshops')], go = {href:g[0], label: hi ? g[2] : g[1]};
  const share = 'https://wa.me/?text=' + encodeURIComponent(`“${q.q}” — ${q.by}\n\nThought for today from ${studioName()}: ${siteUrl()}`);   // no number: visitor picks who to send it to
  return el('section',{class:'qotd','aria-label':hi?'आज का विचार':'Thought for today'},
    el('div',{class:'qotd-mark','aria-hidden':'true'},'“'),
    el('div',{class:'qotd-body'},
      el('div',{class:'eyebrow'}, (hi?'आज का विचार · ':'Thought for today · ') + today),
      el('blockquote',{lang: (hi && q.hi) ? 'hi' : 'en'}, text),
      el('div',{class:'qotd-by'}, '— ', el('b',null,q.by), q.src ? el('span',null, ', ' + q.src) : null),
      el('div',{class:'qotd-actions'},
        el('a',{class:'btn btn-primary',href:go.href,onclick:()=>track('quote_click',{go:q.go||'workshops'})}, go.label + ' →'),
        el('a',{class:'qotd-share',href:share,target:'_blank',rel:'noopener'}, hi?'WhatsApp पर भेजें':'Share on WhatsApp'))));
}
(function(){ const st = document.createElement('style'); st.textContent = `
.qotd{position:relative;margin:56px auto 8px;max-width:860px;display:flex;gap:18px;align-items:flex-start;padding:28px 30px;border-radius:22px;
  background:linear-gradient(135deg,color-mix(in srgb,var(--marigold,#e3a127) 14%,var(--surface)),color-mix(in srgb,var(--rhodo,#c8456a) 10%,var(--surface)));border:1px solid var(--line)}
.qotd-mark{flex:none;font-family:"Instrument Serif",Georgia,serif;font-size:96px;line-height:.8;color:var(--geru);opacity:.8;margin-top:6px}
.qotd-body{min-width:0}
.qotd .eyebrow{color:var(--geru);opacity:1}
.qotd blockquote{margin:10px 0 0;font-family:"Instrument Serif",Georgia,serif;font-style:italic;font-size:clamp(24px,3.2vw,34px);line-height:1.22;color:var(--ink);text-wrap:balance}
.qotd blockquote:lang(hi){font-family:"Tiro Devanagari Hindi",serif;font-style:normal;font-size:clamp(22px,2.8vw,30px);line-height:1.45}
.qotd-by{margin-top:12px;font-size:15px;color:var(--muted)}
.qotd-by b{color:var(--ink);font-weight:700}
.qotd-actions{display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin-top:16px}
.qotd-share{font-size:14px;font-weight:700;color:var(--geru)}
/* in the bottom-left column beside Visit & pay */
.g-left{display:flex;flex-direction:column;gap:16px;min-width:0}
.rb-col>.g-left{display:contents}   /* when enhance.js wraps the column, let the quote fall in after How booking works */
.rb-col .qotd{order:5}
.g-left .qotd{margin:0;max-width:none;padding:24px 24px 22px;gap:12px}
.g-left .qotd-mark{font-size:72px}
.g-left .qotd blockquote{font-size:clamp(22px,2.2vw,30px)}
@media (max-width:640px){.qotd{margin-top:40px;padding:22px 20px;gap:10px}.qotd-mark{font-size:64px}}
`; document.head.appendChild(st); })();

function aboutSection(st){
  const text = (S.lang==='hi' && st.aboutHi) ? st.aboutHi : (st.about || '');
  const story = text.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean).map(p => el('p',null,p));
  const artist = (S.lang==='hi' && st.artistNameHi) || st.artistName || '';
  const h = t('about_h');
  return el('section',{class:'about',id:'about','aria-labelledby':'about-title'},
    el('div',null,
      el('div',{class:'eyebrow'},t('about_eyebrow')),
      el('h2',{id:'about-title'}, h[0], el('em',null,h[1]), h[2]),
      el('div',{class:'story'}, story),
      el('ul',{class:'pillars'}, t('pillars').map(([b,s]) => el('li',null, el('b',null,b), el('span',null,s))))),
    artist ? el('aside',{class:'artist','aria-label':t('meet')},
      el('div',{class:'eyebrow',style:'color:var(--geru);opacity:1'},t('meet')),
      el('div',{class:'artist-head'}, el('img',{class:'avatar-img',src:'logo-512.png',alt:'',onerror:logoRetry}),
        el('div',null, el('h3',null, artist), el('div',{class:'role'}, (S.lang==='hi' && st.artistRoleHi) || st.artistRole || 'Founder & lead artist'))),
      st.artistBio ? el('p',null, (S.lang==='hi' && st.artistBioHi) || st.artistBio) : null,
      st.artistQuote ? el('div',{class:'quote'}, '“'+((S.lang==='hi' && st.artistQuoteHi) || st.artistQuote)+'”') : null,
      (igUrl() || fbUrl()) ? el('div',{class:'social-btns'},
        igUrl() ? el('a',{class:'social-btn social-ig',href:igUrl(),target:'_blank',rel:'noopener','aria-label':S.lang==='hi'?'Instagram पर फ़ॉलो करें':'Follow on Instagram'}, igIcon(), el('span',null,'Instagram')) : null,
        fbUrl() ? el('a',{class:'social-btn social-fb',href:fbUrl(),target:'_blank',rel:'noopener','aria-label':S.lang==='hi'?'Facebook पर फ़ॉलो करें':'Follow on Facebook'}, fbIcon(), el('span',null,'Facebook')) : null) : null) : null);
}

function groupsPanel(groupWA){
  return el('div',{class:'panel'},
    el('h2',null,t('groups_h')), el('p',{class:'desc'},t('groups_d')),
    el('div',{class:'actions',style:'justify-content:flex-start;margin-top:14px'},
      el('button',{type:'button',class:'btn btn-primary',onclick:openEnquiry},t('enquire')),
      groupWA ? el('a',{class:'btn btn-ghost',href:groupWA,target:'_blank',rel:'noopener'},t('ask_wa')) : null));
}
function visitPanel(st){
  const pin = mapCoords();
  const dir = pin ? 'https://www.google.com/maps/dir/?api=1&destination='+pin : (st.mapsUrl || (st.address ? 'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(st.address) : ''));
  return el('div',{class:'panel',id:'visit'},
    el('h2',null,t('visit_h')), el('p',{class:'desc'},t('visit_d')),
    el('ul',{class:'list',style:'margin-top:10px'},
      st.address ? el('li',{class:'row'}, el('span',{class:'meta'},t('studio')), el('span',{style:'text-align:right'},st.address)) : null,
      st.hours ? el('li',{class:'row'}, el('span',{class:'meta'},t('hours')), el('span',null,st.hours)) : null,
      waNumber() ? el('li',{class:'row'}, el('span',{class:'meta'},'WhatsApp'), copyChip(digits(st.whatsapp||CFG.WHATSAPP))) : null,
      digits(CFG.PHONE2||'').length >= 10 ? el('li',{class:'row'}, el('span',{class:'meta'}, S.lang==='hi'?'दूसरा नंबर':'Other number'), copyChip(digits(CFG.PHONE2))) : null,
      st.email ? el('li',{class:'row'}, el('span',{class:'meta'},t('email')), copyChip(st.email)) : null,
      st.upi ? el('li',{class:'row'}, el('span',{class:'meta'},t('upi')), copyChip(st.upi)) : null,
      st.upi ? (() => { const link = upiLink(0, studioName()), hi = S.lang==='hi';
        return el('li',{class:'upi-scan'},
          qrSvg(link, 150),
          el('div',null,
            el('b',null, hi?'स्कैन करके भुगतान करें':'Scan to pay'),
            el('small',{class:'meta'}, hi?'किसी भी UPI ऐप से: GPay, PhonePe, Paytm, BHIM। बुकिंग के बाद सही रकम वाला QR भी दिखता है।':'Works with any UPI app: GPay, PhonePe, Paytm, BHIM. After you book, you also get a QR with the exact amount.'),
            el('a',{class:'btn btn-ghost btn-sm upi-open',href:link}, hi?'UPI ऐप में खोलें':'Open in UPI app'))); })() : null),
    (pin || st.address) ? el('div',{class:'map'}, el('iframe',{title:'Map',loading:'lazy',referrerpolicy:'no-referrer-when-downgrade',src: pin ? 'https://www.google.com/maps?q='+pin+'&z=17&output=embed' : 'https://www.google.com/maps?q='+encodeURIComponent(st.address)+'&output=embed'})) : null,
    dir ? el('a',{class:'btn btn-ghost',href:dir,target:'_blank',rel:'noopener',style:'margin-top:12px'},'📍 '+t('directions')) : null);
}

/* ======================================================== The Makery (walk-in making) */
const MAKERY_DEFAULT = [   // shown if the Sheet's Makery tab can't load; same as the tab's rows. price = ₹ per person per project, materials included
  {name:'Paint a mini canvas', description:'A mountain sunset in acrylics, guided step by step.', includes:'6×6 inch canvas, acrylic colours, brushes, palette, apron', price:449, mins:60, ages:'5+'},
  {name:'Aipan coaster pair', description:'Kumaoni Aipan patterns in geru red and white on two coasters.', includes:'2 wooden coasters, geru and white paint, fine brushes, sealant', price:499, mins:75, ages:'5+'},
  {name:'Decorate a pillar candle', description:'Pressed flowers, napkin art and gold details.', includes:'2×4 inch pillar candle, printed napkins, dried flowers, glue, gold pen', price:449, mins:45, ages:'5+, with a parent'},
  {name:'Pour a scented soy candle', description:'Pick a scent and pour your own candle in about 45 minutes. It sets in 2 to 3 hours, so collect it before we close or the next day. Light it after a week.', includes:'Soy wax, fragrance oil, glass jar with lid, cotton wick, label', price:599, mins:45, ages:'5+, with a parent'},
  {name:'Texture art mini canvas', description:'Raised palette-knife flowers you can feel.', includes:'6×6 inch canvas, texture paste, palette knives, acrylic colours, apron', price:649, mins:90, ages:'5+'},
  {name:"Kids' wooden ornament", description:'A wooden star, heart or animal to hang at home.', includes:'Wooden shape, kid-safe colours, brushes, ribbon', price:349, mins:45, ages:'5+'},
];
const MK_ICONS = [['texture','🖌️'],['aipan','🪔'],['coaster','🪔'],['candle','🕯️'],['canvas','🎨'],['ornament','⭐'],['tote','👜'],['print','👜'],['clay','🏺'],['pot','🏺']];
const MK_MOMENTS = [
  {ic:'🛍️', t:'Off to the mall or market?', d:'Leave the kids, or grandparents, with us. They make something with our team for up to 2 hours while you shop nearby. See the drop-off basics below.',
   hiT:'मॉल या बाज़ार जा रहे हैं?', hiD:'बच्चों या दादा-दादी, नाना-नानी को हमारे पास छोड़ जाइए। आप पास में खरीदारी करें, तब तक वे 2 घंटे तक हमारी टीम के साथ कुछ बनाएँगे। नीचे ड्रॉप-ऑफ़ के नियम देखें।'},
  {ic:'🌧️', t:'Nothing to do this weekend?', d:'Rainy day in the Doon or a free afternoon? Skip the screen and make something you can take home.',
   hiT:'वीकेंड पर कुछ करने को नहीं?', hiD:'बारिश का दिन हो या खाली दोपहर, स्क्रीन छोड़िए और घर ले जाने लायक कुछ बनाइए।'},
  {ic:'🎨', t:'Always wanted to try art?', d:'No experience needed. Pick a project and we guide you step by step, at your own pace.',
   hiT:'कला आज़माना चाहते थे?', hiD:'पहले से कुछ आना ज़रूरी नहीं। प्रोजेक्ट चुनिए, हम कदम-दर-कदम साथ रहेंगे।'},
  {ic:'💛', t:'Friends, family or a date?', d:'Make something together instead of just another coffee. Great for birthdays and catch-ups.',
   hiT:'दोस्त, परिवार या डेट?', hiD:'सिर्फ़ कॉफ़ी की जगह साथ मिलकर कुछ बनाइए। जन्मदिन और मिलने-जुलने के लिए बढ़िया।'},
];
const MK_RULES = [
  'Children 6 and older can be dropped off. Younger children are welcome with an adult who stays.',
  'Candle projects: children need a parent or guardian with them.',
  'Elders are welcome on their own or with family. Tell us about any mobility or hearing needs so we can seat and help them comfortably.',
  'Drop-off is for up to 2 hours per visit.',
  'At check-in we take the mobile number of the family member dropping off. Children are handed back only to that person.',
  'We don\u2019t give food or medicine. Please send snacks or medicines along if needed.',
  'Pay at check-in: one price per person for the project, materials and help included. Each extra half hour after the project is \u20b9149, up to 2 hours in all.',
];
const MK_RULES_HI = [
  '6 साल और उससे बड़े बच्चों को छोड़ सकते हैं। छोटे बच्चे किसी बड़े के साथ आएँ जो साथ रुके।',
  'मोमबत्ती वाले प्रोजेक्ट: बच्चों के साथ माता-पिता या अभिभावक ज़रूरी हैं।',
  'बुज़ुर्गों का अकेले या परिवार के साथ स्वागत है। चलने-फिरने या सुनने से जुड़ी कोई ज़रूरत हो तो बताइए, ताकि हम आराम से बैठा सकें और मदद कर सकें।',
  'ड्रॉप-ऑफ़ एक बार में 2 घंटे तक।',
  'चेक-इन पर छोड़ने वाले परिवार के सदस्य का मोबाइल नंबर लेते हैं। बच्चे सिर्फ़ उसी व्यक्ति को सौंपे जाते हैं।',
  'हम खाना या दवा नहीं देते। ज़रूरत हो तो नाश्ता या दवा साथ भेजें।',
  'भुगतान चेक-इन पर: प्रोजेक्ट की प्रति व्यक्ति एक तय कीमत, सामग्री और मदद सहित। प्रोजेक्ट के बाद हर अतिरिक्त आधे घंटे के \u20b9149, कुल 2 घंटे तक।',
];
const MK_PRICE = [
  'One price per person for each project, shown on its card, materials and help included.',
  'Each project includes up to 1½ hours at the table, so two projects give up to 3 hours. After that it\u2019s \u20b9149 per extra half hour.',
  'Pay by UPI at check-in.',
  'Dropping children off? Each extra half hour after their project is \u20b9149, up to 2 hours in all.',
  'Groups of 5 or more: please reserve a table first.',
  'Birthday or office group? See Parties & groups below.',
];
const MK_PRICE_HI = [
  'हर प्रोजेक्ट की प्रति व्यक्ति एक तय कीमत, जो उसके कार्ड पर लिखी है, सामग्री और मदद सहित।',
  'हर प्रोजेक्ट के साथ टेबल पर डेढ़ घंटे तक का समय शामिल है, यानी दो प्रोजेक्ट पर 3 घंटे तक। उसके बाद हर अतिरिक्त आधे घंटे के \u20b9149।',
  'भुगतान चेक-इन पर UPI से।',
  'बच्चों को छोड़ रहे हैं? प्रोजेक्ट के बाद हर अतिरिक्त आधे घंटे के \u20b9149, कुल 2 घंटे तक।',
  '5 या उससे ज़्यादा लोग: टेबल पहले से रिज़र्व करें।',
  'जन्मदिन या ऑफ़िस ग्रुप? नीचे पार्टी और ग्रुप देखें।',
];
/* Makery questions: shown at the bottom of The Makery. Workshop questions stay in faqItems(). */
function makeryFaqItems(){
  const st = S.settings || {}, hi = S.lang==='hi', hours = String(st.makeryHours||'').trim();
  const place = String(st.makeryPlace||'').trim();
  const when = hours ? (hi ? `${hours}${place ? ', '+place : ''}।` : `${hours}${place ? ', at '+place : ''}.`)
    : (hi ? 'द मेकरी जल्द खुल रहा है। किसी भी प्रोजेक्ट पर “खुलने पर बताएँ” दबाइए, खुलते ही हम WhatsApp पर बता देंगे।'
          : 'The Makery is opening soon. Tap “Notify me” on any project and we’ll message you on WhatsApp as soon as it opens.');
  return hi ? [
    ['द मेकरी, कार्यशाला से कैसे अलग है?','कार्यशाला एक तय तारीख़ और समय पर होती है, जिसमें पूरा ग्रुप कलाकार के साथ एक ही चीज़ बनाता है। द मेकरी में आप जब चाहें आइए, एक छोटा प्रोजेक्ट चुनिए और अपनी रफ़्तार से बनाइए। हर प्रोजेक्ट की एक तय कीमत।'],
    ['कब और कहाँ खुला है?', when],
    ['क्या पहले से बुक करना होगा?','नहीं, सीधे आ जाइए। 5 या उससे ज़्यादा लोगों के लिए टेबल पहले से रिज़र्व करें।'],
    ['कीमत कैसे लगती है?','हर प्रोजेक्ट की प्रति व्यक्ति एक तय कीमत, जो उसके कार्ड पर लिखी है, सारी सामग्री सहित: कैनवास, रंग, ब्रश, वैक्स, एप्रन। हर प्रोजेक्ट के साथ टेबल पर डेढ़ घंटे तक का समय शामिल है (दो प्रोजेक्ट पर 3 घंटे तक); उसके बाद हर अतिरिक्त आधे घंटे के \u20b9149। भुगतान चेक-इन पर UPI से।'],
    ['क्या बच्चों को छोड़कर जा सकते हैं?','हाँ, 6 साल और उससे बड़े बच्चों को 2 घंटे तक छोड़ सकते हैं। चेक-इन पर छोड़ने वाले का मोबाइल नंबर लेते हैं और बच्चे सिर्फ़ उसी को सौंपे जाते हैं। छोटे बच्चे किसी बड़े के साथ आएँ जो साथ रुके। प्रोजेक्ट की कीमत में प्रोजेक्ट का समय शामिल है; उसके बाद हर आधे घंटे के \u20b9149।'],
    ['क्या बुज़ुर्ग या बड़े भी आ सकते हैं?','बिल्कुल। द मेकरी हर उम्र के लिए है। चलने-फिरने या सुनने से जुड़ी कोई ज़रूरत हो तो बताइए, हम आराम से बैठा देंगे और मदद करेंगे।'],
    ['क्या पेंटिंग आनी चाहिए?','नहीं। हर प्रोजेक्ट में हमारी टीम कदम-दर-कदम मदद करती है।'],
    ['बनाई चीज़ कब घर ले जा सकते हैं?','ज़्यादातर चीज़ें उसी दिन। सजाई हुई पिलर मोमबत्ती तुरंत घर जाती है; डाली गई सोया मोमबत्ती को जमने में 2 से 3 घंटे लगते हैं, इसलिए बंद होने से पहले या अगले दिन ले जाइए; टेक्सचर आर्ट को पूरी तरह सूखने में एक दिन लग सकता है।'],
  ] : [
    ['How is The Makery different from a workshop?','A workshop runs on a set date and time, with the whole group making the same piece alongside the artist. At The Makery you walk in when it suits you, pick a small project and make it at your own pace. You pay one price per project.'],
    ['When and where is it open?', when],
    ['Do I need to book?','No, just walk in. For groups of 5 or more, reserve a table first.'],
    ['How does pricing work?','One price per person for each project, shown on its card, with all materials included: canvas, colours, brushes, wax and aprons. Each project includes up to 1½ hours at the table (two projects, up to 3 hours); after that it\u2019s \u20b9149 per extra half hour. Pay by UPI at check-in.'],
    ['Can I drop off my children?','Yes. Children 6 and older can stay for up to 2 hours. At check-in we take the mobile number of the person dropping off, and children are handed back only to them. Younger children are welcome with an adult who stays. The project price covers their project; extra time after it is \u20b9149 per half hour.'],
    ['Can adults and elders join?','Of course. The Makery is for every age. Tell us about any mobility or hearing needs and we’ll seat and help them comfortably.'],
    ['Do I need to know how to paint?','No. Our team helps you step by step with every project.'],
    ['When can I take my piece home?','Most pieces go home the same day. Decorated pillar candles go home straight away; poured soy candles set in 2 to 3 hours, so collect them before we close or the next day; texture art can need a day to dry fully.'],
  ];
}
function makeryFaq(){
  const hi = S.lang==='hi';
  return el('div',{class:'mk-faq',id:'makery-faq'},
    el('h3',{class:'mk-menu-h'}, hi?'द मेकरी FAQ':'Makery FAQs'),
    el('div',{class:'faq-list'}, makeryFaqItems().map(([q,a]) => el('details',{class:'faq-item'},
      el('summary',null, el('span',null,q), el('span',{class:'faq-plus','aria-hidden':'true'},'+')), el('p',null,a)))));
}
const mkPrice = p => Number(p.price || p.rate) || 0;   // per person, per project (the Sheet sends it as rate)
const mkTime = (m, hi) => m < 60 ? `${m} min` : (m % 60 ? `${Math.floor(m/60)} h ${m%60} min` : (m === 60 ? (hi?'1 घंटा':'1 hour') : `${m/60} ${hi?'घंटे':'hours'}`));
const mkIcon = n => (MK_ICONS.find(([k]) => n.toLowerCase().includes(k)) || [0,'✨'])[1];
function makerySection(){
  const list = (S.makery || MAKERY_DEFAULT).filter(p => p && p.name);
  if (!list.length) return null;
  const st = S.settings, hi = S.lang==='hi', hours = String(st.makeryHours||'').trim(), open = !!hours;
  const place = String(st.makeryPlace||'').trim() || st.address || '';
  const card = p => el('article',{class:'mk-card'+(p.soldOut?' is-out':'')},
    p.photo ? el('div',{class:'mk-photo'}, el('img',{src:p.photo,alt:p.name,loading:'lazy'})) : el('div',{class:'mk-icon','aria-hidden':'true'}, mkIcon(p.name)),
    el('h3',null,p.name),
    p.description ? el('p',null,p.description) : null,
    p.includes ? el('div',{class:'mk-inc'}, el('b',null, hi?'शामिल: ':'Includes: '), p.includes) : null,
    el('div',{class:'mk-meta'}, [p.mins ? (hi?`आमतौर पर ${mkTime(p.mins,hi)}`:`Usually ${mkTime(p.mins,hi)}`) : '', p.ages ? (hi?`उम्र ${hiLevel(p.ages)}`:`Ages ${p.ages}`) : ''].filter(Boolean).join(' · ')),
    el('div',{class:'mk-foot'},
      el('span',{class:'mk-price'}, mkPrice(p) ? [el('b',null,inr(mkPrice(p))), el('small',null, hi?' प्रति व्यक्ति':' per person')] : ''),
      p.soldOut ? el('span',{class:'mk-out'}, hi?'अभी उपलब्ध नहीं':'Sold out today')
        : el('button',{type:'button',class:'btn btn-sm '+(open?'btn-primary':'btn-ghost'),onclick:()=>openMakery(p, open)}, open ? (hi?'टेबल रिज़र्व करें':'Reserve a table') : (hi?'खुलने पर बताएँ':'Notify me'))));
  return el('section',{class:'block mk-block',id:'makery'},
    el('div',{class:'block-head mk-head'},
      el('div',null,
        el('div',{class:'eyebrow',style:'color:var(--geru);opacity:1'}, hi?'बनाइए · अनुभव कीजिए · घर ले जाइए':'Make · Experience · Take home'),
        el('h2',null, hi?'द मेकरी':'The Makery'),
        el('p',{class:'desc'}, hi?'आइए, एक प्रोजेक्ट चुनिए और अपनी रफ़्तार से बनाइए। हर प्रोजेक्ट की एक तय कीमत, और सारी सामग्री शामिल: कैनवास, रंग, ब्रश, वैक्स, एप्रन और मदद।'
          :'Walk in, pick a project and make it at your own pace. One price per project, with everything you use included: canvas, colours, brushes, wax, aprons and a helping hand.')),
      el('div',{class:'mk-when'+(open?'':' soon')},
        el('b',null, open ? hours : (hi?'जल्द खुल रहा है':'Opening soon')),
        el('span',null, open ? (place ? place.split(',').slice(0,2).join(',') : '') : (hi?'पहले जानने के लिए "खुलने पर बताएँ" दबाइए':'Tap "Notify me" to hear first')))),
    el('div',{class:'mk-moments'}, MK_MOMENTS.map(m => el('div',{class:'mk-moment'},
      el('span',{class:'mk-m-ic','aria-hidden':'true'}, m.ic),
      el('div',null, el('b',null, hi?m.hiT:m.t), el('p',null, hi?m.hiD:m.d))))),
    el('details',{class:'mk-rules',open:true},
      el('summary',null, hi?'ड्रॉप-ऑफ़ के बुनियादी नियम':'Drop-off basics'),
      el('ul',null, (hi ? MK_RULES_HI : MK_RULES).map(r => el('li',null,r)))),
    el('h3',{class:'mk-menu-h'}, hi?'आज क्या बनाएँगे?':'What will you make today?'),
    el('div',{class:'mk-grid'}, list.map(card)),
    el('div',{class:'mk-rules mk-pricebox'},
      el('div',{class:'mk-box-h'}, hi?'कीमत एक नज़र में':'Pricing at a glance'),
      el('ul',null, (hi ? MK_PRICE_HI : MK_PRICE).map(r => el('li',null,r)))),
    makeryFaq());
}
function openMakery(p, open){
  const c = loadContact(), hi = S.lang==='hi';
  const name = el('input',{autocomplete:'name',value:c.name||''}), phone = el('input',{inputmode:'tel',autocomplete:'tel',value:c.phone||'',placeholder:'10-digit mobile'});
  const people = el('select',null,[1,2,3,4,5,6,8,10].map(n=>el('option',{value:n},n)));
  const est = () => inr(mkPrice(p) * Number(people.value));
  const today = new Date(Date.now() + 330*60000).toISOString().slice(0,10);   // India date
  const day = el('input',{type:'date',min:today,value:today}), time = el('select',null,['Morning','Afternoon','Evening'].map(x=>el('option',{value:x},x)));
  const err = el('div',{class:'err',role:'alert'});
  const msg = () => open
    ? `Hi ${studioName()}! I'd like to reserve a table at The Makery.\nProject: ${p.name} (${inr(mkPrice(p))} per person)\nPeople: ${people.value} (about ${est()})\nDay: ${day.value} · ${time.value}\nI understand each project includes up to 1½ hours at the table, then ₹149 per extra half hour.\nName: ${name.value.trim()}\nPhone: ${phone.value.trim()}`
    : `Hi ${studioName()}! Please tell me when The Makery opens. I'd like to try "${p.name}".\nName: ${name.value.trim()}\nPhone: ${phone.value.trim()}`;
  const send = el('button',{type:'submit',class:'btn btn-primary'}, open ? (hi?'WhatsApp पर भेजें':'Send on WhatsApp') : (hi?'मुझे बताएँ':'Notify me'));
  openModal(modal(el('h2',null, open ? (hi?'टेबल रिज़र्व करें':'Reserve a table at The Makery') : (hi?'खुलने पर बताएँ':'Get told when it opens')),
    el('p',{class:'desc'}, `${mkIcon(p.name)} ${p.name}${mkPrice(p) ? ' · '+inr(mkPrice(p))+(hi?' प्रति व्यक्ति, सामग्री सहित':' per person, materials included') : ''}`),
    el('p',{class:'mk-pop-rule'}, el('span',{'aria-hidden':'true'},'\u23f1\ufe0f '), hi ? 'हर प्रोजेक्ट के साथ टेबल पर डेढ़ घंटे तक का समय शामिल है (दो प्रोजेक्ट पर 3 घंटे तक)। उसके बाद हर अतिरिक्त आधे घंटे के \u20b9149।'
      : 'Each project includes up to 1½ hours at the table (two projects, up to 3 hours). After that it\u2019s \u20b9149 per extra half hour.'),
    el('form',{novalidate:true,onsubmit:e=>{ e.preventDefault(); err.textContent='';
      if (!validPerson(name, phone, err)) return; saveContact({name:name.value.trim(), phone:phone.value.trim()});
      const l = waLink(msg()); if (l) window.open(l,'_blank','noopener');
      track(open ? 'makery_reserve' : 'makery_notify', {project:p.name}); closeModal();
      toast(open ? (hi?'संदेश तैयार है। WhatsApp पर भेज दीजिए।':'Your message is ready. Send it in WhatsApp and we’ll confirm.') : (hi?'धन्यवाद! खुलते ही हम बताएँगे।':'Thanks! We’ll message you when The Makery opens.')); }},
      el('div',{class:'form'}, field(t('name'),name,true), field(t('mobile'),phone),
        open ? field(hi?'कितने लोग':'People', people) : null, open ? field(hi?'दिन':'Day', day) : null, open ? field(hi?'समय':'Time', time) : null), err,
      el('div',{class:'modal-foot'}, el('button',{type:'button',class:'btn btn-ghost',onclick:closeModal}, hi?'रद्द करें':'Cancel'), send))));
}
(function(){ const st = document.createElement('style'); st.textContent = `
.mk-block{position:relative;isolation:isolate;padding-block:46px 50px}
.mk-faq{margin-top:34px}.mk-faq .mk-menu-h{margin:0 0 14px}
.mk-block::before{content:"";position:absolute;top:0;bottom:0;left:calc(50% - 50vw);right:calc(50% - 50vw);z-index:-2;background:rgba(35,135,124,.12)}
.mk-head{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap}
.mk-head h2::after{background:var(--teal)!important}
.mk-when{display:flex;flex-direction:column;gap:2px;padding:12px 18px;border-radius:16px;background:var(--surface);border:1px solid var(--line);min-width:220px}
.mk-when b{font-family:var(--display);font-size:17px;color:var(--teal)}
.mk-when.soon b{color:var(--geru)}
.mk-when span{font-size:13px;color:var(--muted)}
.mk-moments{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-top:22px}
.mk-moment{display:flex;gap:12px;align-items:flex-start;background:rgba(255,255,255,.6);border:1px dashed rgba(35,135,124,.45);border-radius:16px;padding:14px}
.mk-m-ic{flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;font-size:22px;background:var(--surface)}
.mk-moment b{display:block;font-family:var(--display);font-size:15.5px;line-height:1.25;color:var(--ink)}
.mk-moment p{margin:4px 0 0;font-size:13px;line-height:1.45;color:var(--muted)}
.art-toggle-wrap{display:flex;justify-content:center;margin:6px 0 18px}
.art-toggle{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:10px 22px;border-radius:999px;border:1.5px solid var(--geru);background:var(--surface);color:var(--geru);font:inherit;font-weight:700;font-size:15px;cursor:pointer;box-shadow:0 6px 16px -10px rgba(60,20,0,.35)}
.art-toggle:hover{background:var(--geru);color:#fff}
.art-toggle-chev{font-size:13px}
.art-block.art-closed > .art-filters,.art-block.art-closed > .art-grid{display:none!important}
.mk-pop-rule{margin:0 0 14px;padding:10px 12px;border-radius:12px;background:rgba(35,135,124,.1);border:1px solid rgba(35,135,124,.3);font-size:13.5px;line-height:1.45;color:var(--ink)}
.mk-rules{margin-top:14px;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:12px 16px}
.mk-rules summary{cursor:pointer;font-weight:700;color:var(--teal);list-style:none;display:flex;align-items:center;gap:8px}
.mk-rules summary::-webkit-details-marker{display:none}
.mk-rules summary::before{content:"▸";transition:transform .2s}
.mk-rules[open] summary::before{transform:rotate(90deg)}
.mk-rules ul{margin:10px 0 2px;padding-left:20px;display:grid;gap:6px;font-size:14px;line-height:1.5;color:var(--ink)}
.mk-menu-h{font-family:var(--display);font-size:20px;margin:28px 0 0}
.mk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px;margin-top:14px}
@media (max-width:1000px){.mk-moments{grid-template-columns:1fr 1fr}}
.mk-card{background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:18px;display:flex;flex-direction:column;gap:8px;transition:transform .2s,box-shadow .2s}
.mk-card:hover{transform:translateY(-3px);box-shadow:0 14px 28px -18px rgba(60,20,0,.45)}
.mk-card.is-out{opacity:.6}
.mk-icon{width:52px;height:52px;border-radius:14px;display:grid;place-items:center;font-size:28px;background:rgba(35,135,124,.12)}
.mk-photo{margin:-18px -18px 4px;aspect-ratio:4/3;overflow:hidden;border-radius:18px 18px 0 0}
.mk-photo img{width:100%;height:100%;object-fit:cover;display:block}
.mk-card h3{font-family:var(--display);font-size:18px;margin:4px 0 0}
.mk-card p{margin:0;font-size:14px;color:var(--muted);line-height:1.5;flex:1}
.mk-meta{font-size:12.5px;color:var(--muted);font-weight:600}
.mk-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:6px}
.mk-price b{font-size:19px;color:var(--ink)}
.mk-price small{font-size:13px;color:var(--muted);font-weight:600}
.mk-inc{font-size:12.5px;line-height:1.45;color:var(--ink);background:rgba(35,135,124,.08);border-radius:10px;padding:7px 10px}
.mk-inc b{color:var(--teal)}
.mk-out{font-size:13px;font-weight:700;color:var(--muted)}
.mk-pricebox{margin-top:18px}
.mk-box-h{font-weight:700;color:var(--teal)}
@media (max-width:720px){.mk-moments{grid-template-columns:1fr;gap:10px}.mk-moment{padding:12px}.mk-menu-h{font-size:18px;margin-top:22px}.mk-block{padding-block:34px 38px}.mk-grid{grid-template-columns:1fr 1fr;gap:12px}.mk-card{padding:14px}.mk-card h3{font-size:16px}.mk-card p{font-size:13px}.mk-foot{flex-direction:column;align-items:stretch}.mk-foot .btn{width:100%;justify-content:center}.mk-when{min-width:0;width:100%}}
`; document.head.append(st); })();

/* ===================================================== Try Aipan canvas */
let aipanNode = null;
const AP = { strokes:[], cur:null, sym:8, brush:'fine', guide:true };
function aipanSection(){
  if (!aipanNode) aipanNode = buildAipan();
  aipanNode.querySelectorAll('[data-i18n]').forEach(n => { n.textContent = t(n.dataset.i18n); });
  return aipanNode;
}
function buildAipan(){
  const canvas = el('canvas',{class:'ap-canvas',width:'900',height:'900','aria-label':'Drawing area'});
  const ctx = canvas.getContext('2d');
  const guideImg = new Image();
  guideImg.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(MOTIFS.aipan().replace(/currentColor/g,'#ffffff'));
  guideImg.onload = () => draw();
  const W = 900, C = W/2;
  function bg(){ ctx.fillStyle = '#9b3a22'; ctx.fillRect(0,0,W,W); }
  function strokeAll(list){
    for (const s of list){
      const w = s.brush==='thick' ? 14 : 6;
      for (let k=0;k<s.sym;k++){
        for (const mirror of (s.sym>1 ? [1,-1] : [1])){
          ctx.save(); ctx.translate(C,C); ctx.rotate(k*2*Math.PI/s.sym); ctx.scale(mirror,1); ctx.translate(-C,-C);
          ctx.strokeStyle = ctx.fillStyle = '#fffaf2'; ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = w;
          if (s.brush==='dots'){ let last=null; for (const p of s.pts){ if (!last || Math.hypot(p[0]-last[0],p[1]-last[1])>18){ ctx.beginPath(); ctx.arc(p[0],p[1],5.5,0,Math.PI*2); ctx.fill(); last=p; } } }
          else { ctx.beginPath(); s.pts.forEach((p,i)=> i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])); if (s.pts.length===1) ctx.lineTo(s.pts[0][0]+.1,s.pts[0][1]); ctx.stroke(); }
          ctx.restore();
        }
      }
    }
  }
  function draw(withGuide = AP.guide){
    bg();
    if (withGuide && guideImg.complete){ ctx.globalAlpha = .13; ctx.drawImage(guideImg,0,0,W,W); ctx.globalAlpha = 1; }
    strokeAll(AP.strokes); if (AP.cur) strokeAll([AP.cur]);
  }
  const pos = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX-r.left)*W/r.width, (e.clientY-r.top)*W/r.height]; };
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); AP.cur = {pts:[pos(e)], sym:AP.sym, brush:AP.brush}; draw(); e.preventDefault(); });
  canvas.addEventListener('pointermove', e => { if (!AP.cur) return; AP.cur.pts.push(pos(e)); draw(); });
  const end = () => { if (AP.cur){ AP.strokes.push(AP.cur); AP.cur = null; draw(); ping('aipan'); } };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);

  const seg = (items, get, set) => el('div',{class:'ap-seg'}, items.map(([v,key,label]) => { const b = el('button',{type:'button','aria-pressed':get()===v,onclick:()=>{ set(v); b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed', x===b)); }}, key ? el('span',{'data-i18n':key},t(key)) : label); return b; }));
  async function exportBlob(){ draw(false); const blob = await new Promise(r => canvas.toBlob(r,'image/png')); draw(); return blob; }
  // #MyPahadiAipan: send the design straight to the studio (JPEG on a cream background, at most 1200 px)
  function designJpeg(){ draw(false); const k = Math.min(1, 1200 / canvas.width), c = document.createElement('canvas');
    c.width = Math.round(canvas.width * k); c.height = Math.round(canvas.height * k); const x = c.getContext('2d');
    x.fillStyle = '#fbf5ef'; x.fillRect(0, 0, c.width, c.height); x.drawImage(canvas, 0, 0, c.width, c.height); draw(); return c.toDataURL('image/jpeg', 0.88); }
  const enterBtn = el('button',{type:'button',class:'btn btn-primary',onclick:()=>{
    if (!AP.strokes.length) { toast(S.lang==='hi' ? 'पहले कुछ बनाइए, फिर भेजिए।' : 'Draw something first, then send it in.'); return; }
    openAipanEntry(designJpeg()); }}, '🏆 ', el('span',{'data-i18n':'ch_enter'},t('ch_enter')));
  const saveBtn = el('button',{type:'button',class:'btn btn-ghost',onclick:async()=>{
    const blob = await exportBlob(); const a = el('a',{href:URL.createObjectURL(blob),download:'my-aipan-rang-pahadi.png'}); document.body.append(a); a.click(); a.remove(); }}, el('span',{'data-i18n':'save'},t('save')));
  const shareBtn = (navigator.canShare && navigator.share) ? el('button',{type:'button',class:'btn btn-ghost',onclick:async()=>{
    try { const blob = await exportBlob(); const file = new File([blob],'my-aipan.png',{type:'image/png'});
      if (navigator.canShare({files:[file]})) await navigator.share({files:[file], title:'My Aipan', text:`I made this Aipan on ${studioName()}'s website! #MyPahadiAipan @rangpahadi.studio ${siteUrl()}`}); } catch {} }}, el('span',{'data-i18n':'share'},t('share'))) : null;
  const tradWS = () => upcoming().find(w => w.category==='Traditional Indian art' && seatsLeft(w)>0);

  const node = el('section',{class:'block aipan',id:'try-aipan'},
    el('div',{class:'ap-text'},
      el('div',{class:'eyebrow',style:'color:var(--geru);opacity:1'},'ऐपण · Aipan'),
      el('h2',{'data-i18n':'try_h'},t('try_h')), el('p',{class:'desc','data-i18n':'try_sub'},t('try_sub')),
      el('div',{class:'ap-tools'},
        el('div',{class:'ap-label'}, el('span',{'data-i18n':'mirror'},t('mirror'))),
        seg([[1,null,'Off'],[6,null,'×6'],[8,null,'×8'],[12,null,'×12']], ()=>AP.sym, v=>{AP.sym=v;}),
        seg([['fine','fine'],['thick','thick'],['dots','dots']], ()=>AP.brush, v=>{AP.brush=v;}),
        el('div',{class:'actions',style:'justify-content:flex-start'},
          el('button',{type:'button',class:'btn btn-ghost btn-sm',onclick:()=>{AP.guide=!AP.guide;draw();}}, el('span',{'data-i18n':'guide'},t('guide'))),
          el('button',{type:'button',class:'btn btn-ghost btn-sm',onclick:()=>{AP.strokes.pop();draw();}}, el('span',{'data-i18n':'undo'},t('undo'))),
          el('button',{type:'button',class:'btn btn-ghost btn-sm',onclick:()=>{AP.strokes=[];draw();}}, el('span',{'data-i18n':'clear'},t('clear'))))),
      el('div',{class:'actions',style:'justify-content:flex-start;margin-top:16px'}, enterBtn, saveBtn, shareBtn),
      el('div',{class:'ap-challenge'},
        el('b',{'data-i18n':'ch_title'},t('ch_title')),
        el('p',{'data-i18n':'ch_text'},t('ch_text')),
        el('a',{class:'ap-sheet',href:'aipan-colouring-sheet.pdf',download:'Rang-Pahadi-Aipan-colouring-sheet.pdf',onclick:()=>{ track('colouring_sheet_download',{}); ping('sheet'); }}, '🖍️ ', el('span',{'data-i18n':'ch_sheet'},t('ch_sheet')))),
      el('p',{class:'ap-cta'}, el('span',{'data-i18n':'try_cta'},t('try_cta')),' ',
        el('button',{type:'button',class:'quiz-link',onclick:()=>{ const w = tradWS(); if (w) bookOrInterest(w); else { S.cat='Traditional Indian art'; render(); document.getElementById('calendar').scrollIntoView({behavior:'smooth'}); } }}, el('b',null,el('span',{'data-i18n':'book'},t('book')),' →')))),
    el('div',{class:'ap-stage'}, canvas));
  draw();
  return node;
}

(function(){ const st = document.createElement('style'); st.textContent = `
#rp-consent{position:fixed;z-index:60;left:16px;bottom:16px;max-width:420px;background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:16px;padding:14px 16px;box-shadow:0 12px 34px rgba(0,0,0,.18)}
#rp-consent p{margin:0 0 10px;font-size:14px;line-height:1.5}
.rp-consent-btns{display:flex;gap:8px;justify-content:flex-end}
@media (max-width:520px){#rp-consent{left:10px;right:10px;bottom:10px;max-width:none}}
.privacy-note{font-size:12.5px;color:var(--muted);margin:8px 0 0;line-height:1.45}
.footer-legal{font-size:13px}.footer-legal a{color:inherit}
.fb-strip{position:relative;overflow:hidden;max-width:720px;width:calc(100% - 32px);box-sizing:border-box;margin:16px auto 40px;padding:28px 26px 22px;border-radius:24px;border:1px solid var(--line);background:radial-gradient(120% 80% at 100% 0%,rgba(227,161,39,.14),transparent 55%),radial-gradient(90% 70% at 0% 0%,rgba(155,58,34,.10),transparent 60%),var(--surface);box-shadow:0 18px 40px -22px rgba(60,30,15,.35)}
.fb-strip::before{content:"";position:absolute;inset:0 0 auto 0;height:6px;background:linear-gradient(90deg,var(--geru),var(--marigold),var(--teal))}
.fb-ask{display:grid;gap:10px}
.fb-eyebrow{margin:0;font-size:12px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--geru)}
.fb-q{margin:0;font-family:var(--display);font-size:clamp(19px,2.4vw,23px);line-height:1.25;color:var(--ink)}
.fb-sub{margin:-2px 0 6px;font-size:14px;color:var(--muted)}
.fb-scale{display:grid;grid-template-columns:repeat(11,minmax(0,1fr));gap:6px}
.fb-num{height:46px;min-width:0;padding:0;border-radius:12px;border:1.5px solid transparent;font:inherit;font-weight:800;font-size:16px;cursor:pointer;transition:transform .15s ease,box-shadow .15s ease,background .15s ease,color .15s ease}
.fb-num.det{background:rgba(217,83,79,.10);color:#b23b36}
.fb-num.pas{background:rgba(227,161,39,.16);color:#9a6a0b}
.fb-num.pro{background:rgba(35,135,124,.13);color:#1d6f66}
.fb-num:hover{transform:translateY(-3px);box-shadow:0 8px 16px -8px rgba(0,0,0,.35)}
.fb-num:focus-visible{outline:3px solid var(--marigold);outline-offset:2px}
.fb-num[aria-pressed="true"]{color:#fff;transform:translateY(-3px) scale(1.06);box-shadow:0 10px 20px -8px rgba(0,0,0,.4)}
.fb-num.det[aria-pressed="true"]{background:#d9534f}
.fb-num.pas[aria-pressed="true"]{background:#e3a127}
.fb-num.pro[aria-pressed="true"]{background:#23877c}
.fb-meter{height:5px;border-radius:999px;background:linear-gradient(90deg,#d9534f 0%,#e9846a 40%,#e3a127 64%,#23877c 82%);opacity:.75;margin-top:2px}
.fb-ends{display:flex;justify-content:space-between;gap:8px;font-size:13px;color:var(--muted)}
.fb-mood{display:flex;align-items:center;gap:10px;margin:4px 0 0;padding:10px 14px;border-radius:14px;font-weight:700;font-size:15px;animation:fbIn .25s ease}
.fb-mood.det{background:rgba(217,83,79,.10);color:#b23b36}
.fb-mood.pas{background:rgba(227,161,39,.16);color:#8a5e08}
.fb-mood.pro{background:rgba(35,135,124,.13);color:#1d6f66}
.fb-mood-ic{font-size:22px}
@keyframes fbIn{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
.fb-more{margin-top:16px;display:grid;gap:10px}
.fb-more textarea,.fb-more input{width:100%;box-sizing:border-box;font:inherit;font-size:15px;padding:12px 14px;border:1.5px solid var(--line);border-radius:14px;background:var(--paper);color:var(--ink);transition:border-color .15s ease,box-shadow .15s ease,background .15s ease}
.fb-more textarea{min-height:96px;resize:vertical}
.fb-more textarea:focus,.fb-more input:focus{outline:none;border-color:var(--teal);background:var(--surface);box-shadow:0 0 0 4px rgba(35,135,124,.15)}
.fb-row{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.fb-actions{display:flex;justify-content:flex-end}
.fb-send{border-radius:999px;padding:12px 24px;font-size:15px;box-shadow:0 10px 20px -10px rgba(155,58,34,.7)}
.fb-thanks{display:grid;justify-items:center;gap:4px;text-align:center;padding:8px 0 4px;animation:fbIn .3s ease}
.fb-thanks-ic{font-size:40px}
.fb-thanks h3{margin:0;font-family:var(--display);font-size:22px;color:var(--teal)}
.fb-thanks p{margin:0;color:var(--muted)}
@media (max-width:520px){.fb-strip{padding:24px 18px 18px}.fb-row{grid-template-columns:1fr}.fb-scale{grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}.fb-num{height:46px}.fb-meter{display:none}.fb-send{width:100%}}
.linklike{background:none;border:0;padding:0;font:inherit;color:inherit;text-decoration:underline;cursor:pointer}
`; document.head.appendChild(st); })();

/* The challenge entry form: name and mobile (to reach the winner), optional Instagram handle, consent to feature. */
function openAipanEntry(design){
  const c = loadContact(), hi = S.lang==='hi';
  const name = el('input',{autocomplete:'name',value:c.name||''}), phone = el('input',{inputmode:'tel',autocomplete:'tel',value:c.phone||'',placeholder:'10-digit mobile'});
  const insta = el('input',{placeholder:'@yourhandle',autocapitalize:'off',autocomplete:'off'}), hp = honeypot();
  const ok = el('input',{type:'checkbox'}), adult = el('input',{type:'checkbox'}), err = el('div',{class:'err',role:'alert'});   // consent boxes start unticked
  [name, phone].forEach(i => i.addEventListener('input', () => { err.textContent = ''; }));   // clear the message once they fix it
  const send = el('button',{type:'submit',class:'btn btn-primary'}, hi?'भेजें':'Send my entry');
  const body = el('div',{class:'modal',role:'dialog','aria-modal':'true'});
  const done = id => body.replaceChildren(el('div',{class:'apx-done'},
    el('img',{src:design,alt:'',class:'apx-img'}), el('h2',null, hi?'एंट्री मिल गई! 🎉':'Entry received! 🎉'),
    el('p',{class:'desc'}, hi?'महीने के आख़िर में विजेता की घोषणा हमारी Instagram स्टोरी पर होगी, और जीतने पर हम आपको संदेश करेंगे।':'We announce the winner on our Instagram Stories at the end of the month, and we’ll message you if you win.'),
    el('p',{class:'meta'}, (hi?'रेफ़रेंस: ':'Reference: '), el('b',null,id)),
    el('p',{class:'desc'}, hi?'चाहें तो इसे #MyPahadiAipan के साथ Instagram पर भी पोस्ट करें।':'Want to show it off? Post it on Instagram with #MyPahadiAipan too.'),
    el('div',{class:'modal-foot'}, el('button',{type:'button',class:'btn btn-primary',onclick:closeModal}, t('close')))));
  body.append(el('h2',null, hi?'चैलेंज में भेजें':'Enter the #MyPahadiAipan challenge'),
    el('p',{class:'desc'}, hi?'हर महीने सबसे अच्छा डिज़ाइन आकांक्षा असली प्लेट पर हाथ से पेंट करती हैं।':'Every month Akanksha hand-paints the best design on a real plate for its creator.'),
    el('img',{src:design,alt:hi?'आपका ऐपण':'Your Aipan',class:'apx-img'}),
    el('form',{novalidate:true,onsubmit:async e=>{ e.preventDefault(); err.textContent='';
      if (!validPerson(name, phone, err)) return;
      if (!adult.checked) { err.textContent = hi?'कृपया पुष्टि करें कि आप 18+ हैं या माता-पिता/अभिभावक हैं।':'Please confirm you are 18 or over, or a parent or guardian sending this for a child.'; return; }
      saveContact({name:name.value.trim(), phone:phone.value.trim()});
      send.disabled = true; send.textContent = hi?'भेज रहे हैं…':'Sending…';
      try { const r = await api('aipanEntry', {name:name.value.trim(), phone:phone.value.trim(), instagram:insta.value.trim(), feature:ok.checked, adult:adult.checked, design, website:hp.value});
        if (r.ok) { track('aipan_entry',{}); done(r.id); return; } err.textContent = r.message || t('err_generic'); }
      catch { err.textContent = t('err_generic'); }
      send.disabled = false; send.textContent = hi?'भेजें':'Send my entry'; }},
      el('div',{class:'form'}, field(t('name'),name), field(t('mobile'),phone),
        field(hi?'Instagram (वैकल्पिक)':'Instagram handle (optional)', insta, true),
        el('label',{class:'full apx-ok'}, adult, ' ', hi?'मैं 18 साल या उससे बड़ा/बड़ी हूँ, या बच्चे की ओर से भेजने वाला माता-पिता/अभिभावक हूँ':'I am 18 or over, or I’m a parent or guardian sending this for my child'),
        el('label',{class:'full apx-ok'}, ok, ' ', hi?'(वैकल्पिक) आप मेरा डिज़ाइन मेरे पहले नाम के साथ Instagram पर दिखा सकते हैं':'(Optional) You can show this design on Instagram with the artist’s first name'), hp), err,
      el('p',{class:'meta',style:'margin-top:4px'}, hi?'आपका नंबर सिर्फ़ विजेता बनने पर संपर्क के लिए है।':'Your number is only used to contact you if you win.'),
      el('div',{class:'modal-foot'}, el('button',{type:'button',class:'btn btn-ghost',onclick:closeModal}, t('cancel')), send)));
  openModal(body);
}
(function(){ const st = document.createElement('style'); st.textContent = `
.apx-img{display:block;width:180px;height:180px;object-fit:cover;border-radius:50%;margin:12px auto;box-shadow:0 6px 18px rgba(0,0,0,.18)}
.form label.apx-ok{display:flex;flex-direction:row;gap:10px;align-items:flex-start;font-size:14px;font-weight:500;line-height:1.4;color:var(--ink)}
.form label.apx-ok input{flex:none;width:18px;height:18px;margin:2px 0 0;padding:0;accent-color:var(--geru)}
.apx-done{text-align:center}
.ap-challenge{margin-top:18px;padding:14px 16px;border-radius:14px;background:color-mix(in srgb,var(--marigold,#e3a127) 16%,var(--surface));border:1px dashed color-mix(in srgb,var(--geru) 40%,transparent)}
.ap-challenge b{display:block;color:var(--geru);font-size:15.5px}
.ap-challenge p{margin:6px 0 10px;font-size:14px;line-height:1.5;color:var(--ink)}
.ap-sheet{font-size:14px;font-weight:700;color:var(--geru)}
`; document.head.appendChild(st); })();

/* ================================================ Try Texture Art canvas
 * Palette-knife paste on a canvas, simulated as height: each stroke raises (or carves) the surface,
 * and the surface is lit from the top left so ridges catch the light like real texture paste. */
let textureNode = null;
const TX = { strokes:[], redo:[], cleared:null, tool:'petal', color:'blush', size:1, base:'cream', guide:true };
const TX_COLORS = { white:['#f7f2ea','White','सफ़ेद'], blush:['#e6a7a2','Blush pink','गुलाबी'], sage:['#9db897','Sage green','हल्का हरा'], ochre:['#d4a046','Ochre','गेरुआ'],
  teal:['#3d8789','Teal','फ़िरोज़ी'], terracotta:['#a8452b','Terracotta','टेराकोटा'], charcoal:['#302e34','Charcoal','काला'], gold:['#c9a043','Gold','सुनहरा'] };
const TX_BASES = { cream:[241,235,224], charcoal:[48,46,50], blush:[236,212,205] };
const TX_TOOLS = ['petal','leaf','spread','dots','carve','drybrush'];
function textureSection(){
  if (!textureNode) textureNode = buildTexture();
  textureNode.querySelectorAll('[data-i18n]').forEach(n => { n.textContent = t(n.dataset.i18n); });
  textureNode.querySelectorAll('[data-color]').forEach(b => { const c = TX_COLORS[b.dataset.color]; b.setAttribute('aria-label', S.lang==='hi' ? c[2] : c[1]); b.title = b.getAttribute('aria-label'); });
  return textureNode;
}
function buildTexture(){
  const W = 600, N = W*W;
  const canvas = el('canvas',{class:'tx-canvas',width:String(W),height:String(W),'aria-label':'Texture art canvas'});
  const ctx = canvas.getContext('2d'), img = ctx.createImageData(W, W), px = img.data;
  const H = new Float32Array(N), UNDER = new Float32Array(N), SID = new Int32Array(N);
  const R = new Float32Array(N), G = new Float32Array(N), B = new Float32Array(N), M = new Uint8Array(N);
  const WEAVE = new Float32Array(N);
  for (let y=0;y<W;y++) for (let x=0;x<W;x++){   // primed linen: a fine weave plus a little grain
    const g = Math.sin(x*12.9898 + y*78.233) * 43758.5453; const grain = g - Math.floor(g);
    WEAVE[y*W+x] = 0.012*(Math.sin(x*1.7)+1)*(Math.sin(y*1.7)+1)/4 + 0.008*grain;
  }
  const hex = h => [parseInt(h.slice(1,3),16), parseInt(h.slice(3,5),16), parseInt(h.slice(5,7),16)];
  let seq = 0;
  function reset(){ const c = TX_BASES[TX.base]; H.set(WEAVE); R.fill(c[0]); G.fill(c[1]); B.fill(c[2]); M.fill(0); SID.fill(0); }
  const sm = (a,b,x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
  const hash = n => { const v = Math.sin(n*127.1)*43758.5453; return v - Math.floor(v); };
  const noise = x => { const i = Math.floor(x), f = x - i, u = f*f*(3-2*f); return hash(i)*(1-u) + hash(i+1)*u; };   // smooth, irregular 1-D noise
  const union = (a, b) => !a ? b : !b ? a : [Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])];

  // one dab of paste (or one scrape of the carving tool / one sweep of the dry brush); returns its bounding box
  function stamp(cx, cy, dx, dy, r, th, col, tool, id, metal, seed){
    const x0 = Math.max(1, Math.floor(cx-r-1)), x1 = Math.min(W-2, Math.ceil(cx+r+1));
    const y0 = Math.max(1, Math.floor(cy-r-1)), y1 = Math.min(W-2, Math.ceil(cy+r+1));
    const along = tool==='spread' ? 0.42 : tool==='drybrush' ? 0.5 : 0.55, mix = tool==='spread' ? 0.55 : 0.85;
    for (let y=y0;y<=y1;y++) for (let x=x0;x<=x1;x++){
      const ox = x-cx, oy = y-cy, u = ox*dx + oy*dy, v = -ox*dy + oy*dx, i = y*W+x;
      if (tool==='drybrush'){   // colour only where the paste stands up, in broken bristle streaks
        const d = Math.hypot(u/(r*along), v/r); if (d>=1) continue;
        const raised = H[i] - WEAVE[i]; if (raised < 0.1) continue;
        const a = sm(0.1,0.45,raised) * (1 - sm(0.55,1,d)) * sm(0.42,0.78, noise(v*0.9 + seed*7.1)) * sm(0.2,0.6, noise(u*0.15 + v*0.05 + seed)) * 0.75;   // broken, scratchy bristle marks
        R[i] += (col[0]-R[i])*a; G[i] += (col[1]-G[i])*a; B[i] += (col[2]-B[i])*a;
        if (a > 0.22 && metal) M[i] = 1;
        continue;
      }
      if (SID[i] !== id){ SID[i] = id; UNDER[i] = H[i]; }
      if (tool==='carve'){      // scrape a groove into the paste, never below the canvas
        const d = Math.hypot(u/(r*0.6), v/r); if (d>=1) continue;
        if (d < 0.6){ const h = Math.max(WEAVE[i]*0.6, UNDER[i] - th*(1 - sm(0.15,0.6,d))); if (h < H[i]) H[i] = h; }
        else if (UNDER[i] - WEAVE[i] > 0.1){ const h = UNDER[i] + 0.16*sm(0.6,0.75,d)*(1 - sm(0.8,1,d)); if (h > H[i]) H[i] = h; }   // paste pushed up beside the groove
        continue;
      }
      let d, p;
      if (tool==='dots'){ d = Math.hypot(ox,oy)/r; if (d>=1) continue; p = Math.sqrt(1-d*d); }
      else {
        d = Math.hypot(u/(r*along), v/r); if (d>=1) continue;
        p = 1 - sm(tool==='spread' ? 0.6 : tool==='leaf' ? 0.65 : 0.7, 1, d);           // flat-topped paste with soft edges
        p *= 1 + (tool==='spread' ? 0.2 : tool==='leaf' ? 0.08 : 0.12) * (noise(v*0.2 + seed*13.7) - 0.5) * 2;   // uneven drag lines
        if (tool==='leaf') p *= 1 - 0.35*Math.exp(-(v*v)/(r*r*0.012));                   // the leaf's centre vein
      }
      const h = WEAVE[i]*0.2 + (UNDER[i]-WEAVE[i])*0.45 + th*p;   // paste covers the weave; earlier paste still shows a little
      if (h > H[i]) H[i] = h;
      const a = sm(0, 0.18, p) * mix;
      R[i] += (col[0]-R[i])*a; G[i] += (col[1]-G[i])*a; B[i] += (col[2]-B[i])*a;
      if (a > 0.4) M[i] = metal ? 1 : 0;
    }
    return [x0,y0,x1,y1];
  }
  // feeds one stroke's points in order; live drawing and replay use the same steps, so undo redraws identically
  function runner(s){
    const st = { id: ++seq, last:null, dist:0, carry:0 }, col = hex(TX_COLORS[s.color][0]), metal = s.color==='gold', m = s.size || 1, sd = s.seed || 0;
    const sp = s.tool==='dots' ? 22*m : 2;
    const dab = (x, y, dx, dy, dist) => {
      switch (s.tool){
        case 'dots': return stamp(x, y, 1, 0, 12*m, 1.0, col, 'dots', st.id, metal, sd);
        case 'spread': return stamp(x, y, dx, dy, 34*m, 0.42, col, 'spread', st.id, metal, sd);
        case 'carve': return stamp(x, y, dx, dy, 8*m, 0.85, col, 'carve', st.id, metal, sd);
        case 'drybrush': return stamp(x, y, dx, dy, 24*m, 0, col, 'drybrush', st.id, metal, sd);
        case 'leaf': { const w = Math.sin(Math.PI*Math.min(1, dist/(130*m)));                 // widens, then tapers to a point
          return stamp(x, y, dx, dy, (3 + 17*w)*m, 0.32 + 0.55*w, col, 'leaf', st.id, metal, sd); }
        default: { const f = Math.max(0, 1 - dist/(150*m));                                    // petal: thick at the press, thinning as it pulls
          return stamp(x, y, dx, dy, (4 + 22*Math.pow(f, 0.8))*m, 0.3 + 0.85*f, col, 'petal', st.id, metal, sd); }
      }
    };
    const feed = p => {
      if (!st.last){ st.last = p; if (s.tool==='dots') return dab(p[0], p[1], 1, 0, 0); st.pending = true; return null; }   // others wait for the pull direction
      const lx = p[0]-st.last[0], ly = p[1]-st.last[1], len = Math.hypot(lx, ly);
      if (len < 0.5) return null;
      const dx = lx/len, dy = ly/len; let box = null, d = sp - st.carry;
      if (st.pending){ st.pending = false; box = dab(st.last[0], st.last[1], dx, dy, 0); }
      for (; d <= len; d += sp) box = union(box, dab(st.last[0]+dx*d, st.last[1]+dy*d, dx, dy, st.dist+d));
      st.carry = len - (d - sp); st.dist += len; st.last = p;
      return box;
    };
    feed.finish = () => {   // a tap without a pull leaves a small mound (paste tools only)
      if (!st.pending) return null; st.pending = false;
      if (s.tool==='carve' || s.tool==='drybrush') return null;
      return stamp(st.last[0], st.last[1], 1, 0, 14*m, 0.9, col, 'dots', st.id, metal, sd);
    };
    return feed;
  }
  const applyStroke = s => { const run = runner(s); let box = null; for (const p of s.pts) box = union(box, run(p)); return union(box, run.finish()); };

  // light from the top left by default; "Tilt the light" swings it round. Paste is satin, gold is metallic
  let L, HV;
  function setLight(az){ const el_ = 0.6; L = [Math.cos(el_)*Math.cos(az), Math.cos(el_)*Math.sin(az), Math.sin(el_)];
    const h = [L[0], L[1], L[2]+1], n = Math.hypot(...h); HV = h.map(x => x/n); }
  const HOME_AZ = -2.3; setLight(HOME_AZ);
  function shade(x0, y0, x1, y1){
    x0 = Math.max(1, x0-2); y0 = Math.max(1, y0-2); x1 = Math.min(W-2, x1+2); y1 = Math.min(W-2, y1+2);
    for (let y=y0;y<=y1;y++) for (let x=x0;x<=x1;x++){
      const i = y*W+x, nx = -(H[i+1]-H[i-1])*12, ny = -(H[i+W]-H[i-W])*12, inv = 1/Math.sqrt(nx*nx+ny*ny+1);
      const dif = Math.max(0, (nx*L[0]+ny*L[1]+L[2])*inv), nh = Math.max(0, (nx*HV[0]+ny*HV[1]+HV[2])*inv);
      const o = i*4;
      if (M[i]){ const s = Math.pow(nh, 30)*1.15, k = 0.6 + 0.55*dif;
        px[o] = R[i]*k + s*255; px[o+1] = G[i]*k + s*226; px[o+2] = B[i]*k + s*150; }
      else { const s = Math.pow(nh, 18)*0.2, k = 0.73 + 0.5*dif;
        px[o] = R[i]*k + s*255; px[o+1] = G[i]*k + s*255; px[o+2] = B[i]*k + s*255; }
      px[o+3] = 255;
    }
    ctx.putImageData(img, 0, 0, x0, y0, x1-x0+1, y1-y0+1);
  }
  const shadeAll = () => shade(1, 1, W-2, W-2);
  function redrawAll(){ reset(); for (const s of TX.strokes) applyStroke(s); shadeAll(); }
  for (let i=0;i<N;i++) px[i*4+3] = 255;

  let cur = null, run = null, dirty = null, raf = 0, busy = false;
  const addDirty = b => { if (!b) return; dirty = union(dirty, b.slice());
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; const d = dirty; dirty = null; if (d) shade(...d); }); };
  const pos = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX-r.left)*W/r.width, (e.clientY-r.top)*W/r.height]; };
  const commit = s => { TX.strokes.push(s); TX.redo = []; TX.cleared = null; ping('texture'); };
  canvas.addEventListener('pointerdown', e => { if (busy) return; canvas.setPointerCapture(e.pointerId); cur = { tool:TX.tool, color:TX.color, size:TX.size, seed: Math.floor(Math.random()*1000), pts:[] }; run = runner(cur); const p = pos(e); cur.pts.push(p); addDirty(run(p)); e.preventDefault(); });
  canvas.addEventListener('pointermove', e => { if (!cur) return; for (const ev of (e.getCoalescedEvents ? e.getCoalescedEvents() : [e])){ const p = pos(ev); cur.pts.push(p); addDirty(run(p)); } });
  const end = () => { if (cur){ addDirty(run.finish()); commit(cur); cur = null; run = null; } };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);

  function undo(){ if (busy) return; if (TX.strokes.length) TX.redo.push(TX.strokes.pop()); else if (TX.cleared){ TX.strokes = TX.cleared; TX.cleared = null; } else return; redrawAll(); }
  function redo(){ if (busy || !TX.redo.length) return; const s = TX.redo.pop(); TX.strokes.push(s); addDirty(applyStroke(s)); }
  function clear(){ if (busy || !TX.strokes.length) return; TX.cleared = TX.strokes; TX.strokes = []; TX.redo = []; redrawAll(); }   // Undo brings it back

  // "Try a sample": a flowering branch on the guide's layout, painted stroke by stroke
  function sampleStrokes(){
    const line = (a, b, n = 12) => Array.from({length:n+1}, (_, k) => [a[0]+(b[0]-a[0])*k/n, a[1]+(b[1]-a[1])*k/n]);
    const bez = (p0, p1, p2, p3, n) => Array.from({length:n+1}, (_, k) => { const t = k/n, u = 1-t;
      return [u*u*u*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t*t*t*p3[0], u*u*u*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t*t*t*p3[1]]; });
    const out = [], add = (tool, color, size, pts) => out.push({ tool, color, size, seed: out.length*37 % 1000, pts });
    add('spread','terracotta',0.28, bez([70,540],[170,470],[230,400],[300,330],30).concat(bez([300,330],[370,260],[430,190],[540,90],30).slice(1)));
    add('spread','terracotta',0.22, bez([300,330],[260,300],[220,290],[170,300],16));
    add('spread','terracotta',0.22, bez([420,210],[450,250],[470,280],[470,330],16));
    for (const [a, b] of [[[120,500],[60,450]], [[150,478],[190,540]], [[255,372],[205,345]], [[350,282],[400,322]], [[395,232],[352,182]], [[490,150],[545,170]], [[205,302],[215,250]]]) add('leaf','sage',0.75, line(a, b));
    [[165,300,'blush'], [300,250,'white'], [470,335,'blush'], [430,140,'white'], [220,430,'blush'], [540,90,'white']].forEach(([cx, cy, c], f) => {
      const n = 5, rad = cy===90 ? 28 : 46, sz = cy===90 ? 0.6 : 0.9;
      for (let k=0;k<n;k++){ const a = k*2*Math.PI/n + f*0.6; add('petal', c, sz, line([cx+rad*Math.cos(a), cy+rad*Math.sin(a)], [cx+7*Math.cos(a), cy+7*Math.sin(a)], 14)); }
      add('dots','gold',0.7,[[cx,cy]]);
    });
    add('drybrush','gold',1, line([120,270],[330,250],20)); add('drybrush','gold',1, line([430,330],[500,350],10));
    return out;
  }
  function sample(){
    if (busy) return; busy = true; TX.redo = []; TX.cleared = null;
    const queue = sampleStrokes();
    const step = () => { for (let k=0; k<2 && queue.length; k++){ const s = queue.shift(); TX.strokes.push(s); addDirty(applyStroke(s)); }
      if (queue.length) requestAnimationFrame(step); else busy = false; };
    step();
  }
  // "Tilt the light": swing the light once round the canvas, like turning a real textured piece in your hands
  function tilt(){
    if (busy) return; busy = true; const t0 = performance.now(), dur = 2600;
    const frame = now => { const k = Math.min(1, (now - t0)/dur), e = k<0.5 ? 2*k*k : 1 - Math.pow(-2*k+2, 2)/2;
      setLight(HOME_AZ + e*2*Math.PI); shadeAll();
      if (k < 1) requestAnimationFrame(frame); else { setLight(HOME_AZ); shadeAll(); busy = false; } };
    requestAnimationFrame(frame);
  }

  // pencil layout like the workshop's: a branch line and flower centres
  const guide = el('div',{class:'tx-guide','aria-hidden':'true',html:'<svg viewBox="0 0 600 600" fill="none" stroke="#5a524b" stroke-width="2" stroke-dasharray="6 7" stroke-linecap="round"><path d="M70 540 C 170 470, 230 400, 300 330 S 430 190, 540 90"/><path d="M300 330 C 260 300, 220 290, 170 300"/><path d="M420 210 C 450 250, 470 280, 470 330"/><circle cx="165" cy="300" r="34"/><circle cx="300" cy="250" r="40"/><circle cx="470" cy="335" r="34"/><circle cx="430" cy="140" r="30"/><circle cx="220" cy="430" r="36"/><circle cx="540" cy="90" r="22"/></svg>'});
  const frame = el('div',{class:'tx-frame'}, canvas, guide);
  const showGuide = () => { guide.style.display = TX.guide ? '' : 'none'; guide.classList.toggle('on-dark', TX.base==='charcoal'); };

  const tip = el('p',{class:'tx-tip'}, el('span',{'data-i18n':'tip_'+TX.tool},t('tip_'+TX.tool)));
  const seg = (items, get, set) => el('div',{class:'ap-seg'}, items.map(([v,key]) => { const b = el('button',{type:'button','aria-pressed':get()===v,onclick:()=>{ set(v); b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed', x===b)); }}, el('span',{'data-i18n':key},t(key))); return b; }));
  const setTool = v => { TX.tool = v; const s = tip.firstChild; s.dataset.i18n = 'tip_'+v; s.textContent = t('tip_'+v); };
  const swatches = el('div',{class:'tx-swatches'}, Object.entries(TX_COLORS).map(([k,[c,en]]) => { const b = el('button',{type:'button','data-color':k,'aria-label':en,title:en,'aria-pressed':TX.color===k,style:`--sw:${c}`,class: k==='gold' ? 'gold' : null,onclick:()=>{ TX.color = k; b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed', x===b)); }}); return b; }));
  const getBlob = () => new Promise(r => canvas.toBlob(r,'image/png'));
  const saveBtn = el('button',{type:'button',class:'btn btn-primary',onclick:async()=>{
    const blob = await getBlob(); const a = el('a',{href:URL.createObjectURL(blob),download:'my-texture-art-rang-pahadi.png'}); document.body.append(a); a.click(); a.remove(); }}, el('span',{'data-i18n':'save'},t('save')));
  const shareBtn = (navigator.canShare && navigator.share) ? el('button',{type:'button',class:'btn btn-ghost',onclick:async()=>{
    try { const file = new File([await getBlob()],'my-texture-art.png',{type:'image/png'});
      if (navigator.canShare({files:[file]})) await navigator.share({files:[file], title:'My texture art', text:`I made this texture art on ${studioName()}'s website! ${siteUrl()}`}); } catch {} }}, el('span',{'data-i18n':'share'},t('share'))) : null;
  const textureWS = () => upcoming().find(w => w.category==='Mixed media & texture' && seatsLeft(w)>0);
  const small = (key, fn) => el('button',{type:'button',class:'btn btn-ghost btn-sm',onclick:fn}, el('span',{'data-i18n':key},t(key)));

  const node = el('section',{class:'block aipan texture',id:'try-texture'},
    el('div',{class:'ap-text'},
      el('div',{class:'eyebrow',style:'color:var(--geru);opacity:1'},'टेक्सचर · Texture art'),
      el('h2',{'data-i18n':'tx_h'},t('tx_h')), el('p',{class:'desc','data-i18n':'tx_sub'},t('tx_sub')),
      el('div',{class:'ap-tools'},
        el('div',{class:'ap-label'}, el('span',{'data-i18n':'knife'},t('knife'))),
        seg(TX_TOOLS.map(k => [k,k]), ()=>TX.tool, setTool), tip,
        el('div',{class:'tx-row'},
          el('div',null, el('div',{class:'ap-label'}, el('span',{'data-i18n':'size'},t('size'))),
            seg([[0.7,'sz_s'],[1,'sz_m'],[1.35,'sz_l']], ()=>TX.size, v=>{TX.size=v;})),
          el('div',null, el('div',{class:'ap-label'}, el('span',{'data-i18n':'canvas'},t('canvas'))),
            seg([['cream','base_cream'],['charcoal','base_charcoal'],['blush','base_blush']], ()=>TX.base, v=>{ if (busy) return; TX.base=v; showGuide(); redrawAll(); }))),
        el('div',{class:'ap-label'}, el('span',{'data-i18n':'colour'},t('colour'))),
        swatches,
        el('div',{class:'actions',style:'justify-content:flex-start'},
          small('guide', ()=>{TX.guide=!TX.guide;showGuide();}), small('undo', undo), small('redo', redo), small('clear', clear)),
        el('div',{class:'actions',style:'justify-content:flex-start'},
          small('sample', sample), small('tilt', tilt))),
      el('div',{class:'actions',style:'justify-content:flex-start;margin-top:16px'}, saveBtn, shareBtn),
      el('p',{class:'ap-cta'}, el('span',{'data-i18n':'tx_cta'},t('tx_cta')),' ',
        el('button',{type:'button',class:'quiz-link',onclick:()=>{ const w = textureWS(); if (w) bookOrInterest(w); else { S.cat='Mixed media & texture'; render(); document.getElementById('calendar').scrollIntoView({behavior:'smooth'}); } }}, el('b',null,el('span',{'data-i18n':'book'},t('book')),' →')))),
    el('div',{class:'ap-stage'}, frame));
  redrawAll(); showGuide();
  return node;
}
(function(){ const st = document.createElement('style'); st.textContent = `
.tx-frame{position:relative;width:100%;max-width:520px;aspect-ratio:1}
.tx-canvas{display:block;width:100%;height:100%;border-radius:6px;touch-action:none;cursor:crosshair;background:#f1ebe0;box-shadow:0 0 0 1px rgba(0,0,0,.06),7px 7px 0 #e2d6c5,0 20px 40px rgba(60,20,0,.18)}
.tx-guide{position:absolute;inset:0;pointer-events:none;opacity:.32}
.tx-guide.on-dark{filter:invert(1);opacity:.4}
.tx-guide svg{width:100%;height:100%;display:block}
.tx-tip{margin:-2px 0 0;font-size:13px;color:var(--muted);min-height:1.4em}
.tx-row{display:flex;flex-wrap:wrap;gap:12px 22px}
.tx-row > div{display:flex;flex-direction:column;gap:8px}
.tx-swatches{display:flex;flex-wrap:wrap;gap:8px}
.tx-swatches button{width:34px;height:34px;border-radius:50%;border:3px solid var(--paper);background:var(--sw);box-shadow:0 0 0 1px var(--line);cursor:pointer;padding:0}
.tx-swatches button.gold{background:linear-gradient(135deg,#f3dc8a,#c9a043 45%,#8f6b1f 75%,#e9cf7a)}
.tx-swatches button[aria-pressed="true"]{box-shadow:0 0 0 2px var(--geru)}
.hero-back{display:inline-flex;align-items:center;gap:6px;margin-bottom:18px;padding:7px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.45);background:rgba(255,255,255,.14);color:#fff;font:inherit;font-weight:700;font-size:14px;cursor:pointer}
.hero-back:hover{background:rgba(255,255,255,.24)}
@media (max-width:400px){.navlinks{gap:2px}.navlinks a{padding:6px 7px;font-size:13.5px}}
@media (max-width:340px){.navlinks{gap:0}.navlinks a{padding:6px 4px;font-size:12px}}
/* phones: the drawing stays on screen while you scroll through the tools below it */
@media (max-width:760px){
  .aipan .ap-stage{position:sticky;top:0;z-index:5;background:var(--surface);padding:10px 0 12px;margin:-10px 0 0;box-shadow:0 10px 12px -12px rgba(60,20,0,.35)}
  .aipan .ap-canvas,.aipan .tx-frame{width:min(100%,52svh);max-width:min(100%,52svh)}
}
`; document.head.append(st); })();

/* =============================================================== modals */
let lastFocus = null;
function openModal(node, size){
  lastFocus = document.activeElement;
  const ov = el('div',{class:'overlay'+(size?' '+size:''),onclick:e=>{ if(e.target===ov) closeModal(); }}, node);
  const form = node.querySelector('form'), foot = form && form.querySelector('.modal-foot');
  if (foot && !form.querySelector('.privacy-note')) form.insertBefore(el('p',{class:'privacy-note'},
    S.lang==='hi' ? 'आपकी जानकारी सिर्फ़ इसी अनुरोध के लिए इस्तेमाल होती है। ' : 'We use these details only for this request and never share them. ',
    el('a',{href:'privacy.html',target:'_blank',rel:'noopener'}, S.lang==='hi'?'गोपनीयता नीति':'Privacy policy')), foot);
  const hasClose = [...node.querySelectorAll('.modal-foot button, .wsd-close')].some(b => [t('close'), t('cancel'), t('done'), 'Cancel', 'रद्द करें'].includes(b.textContent.trim()));
  if (node.classList.contains('modal') && !hasClose && !node.querySelector('.modal-x'))   // popups without their own Close button get a ×
    node.prepend(el('button',{type:'button',class:'modal-x','aria-label':S.lang==='hi'?'बंद करें':'Close',onclick:closeModal}, '×'));
  const h = node.querySelector('h2,h3');   // the dialog is announced by its heading
  if (h && !node.getAttribute('aria-labelledby')) { h.id = h.id || 'modal-h-' + (++modalSeq); node.setAttribute('aria-labelledby', h.id); }
  document.getElementById('modalRoot').replaceChildren(ov);
  document.documentElement.classList.add('modal-open');   // the page behind stays still while a popup is open
  const f = node.querySelector('input:not([tabindex="-1"]),select,textarea,button:not(.modal-x)'); if (f) f.focus({preventScroll:true});
}
function closeModal(){ document.getElementById('modalRoot').replaceChildren(); document.documentElement.classList.remove('modal-open'); if (lastFocus && lastFocus.focus) lastFocus.focus({preventScroll:true}); }
document.addEventListener('keydown', e => {
  const root = document.getElementById('modalRoot'); if (!root || !root.children.length) return;
  if (e.key==='Escape') { closeModal(); return; }
  if (e.key !== 'Tab') return;   // keep keyboard focus inside the open popup
  const items = [...root.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([tabindex="-1"]),select,textarea,[tabindex]:not([tabindex="-1"])')].filter(x => x.offsetParent !== null);
  if (!items.length) return;
  const first = items[0], last = items[items.length-1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && (document.activeElement === last || !root.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
});
const modal = (...kids) => el('div',{class:'modal',role:'dialog','aria-modal':'true'}, ...kids);
let modalSeq = 0;
/* Forms start empty: we don't remember names or numbers on the device (phones are often shared). Old saved details are removed. */
try { localStorage.removeItem('rp-contact'); } catch {}
function loadContact(){ return {}; }
function saveContact(){}
const field = (label, input, full) => el('label',{class:full?'full':null}, label, input);
/* Spam trap: real people never see or fill this. visibility:hidden (in .hp) and the ignore flags stop browsers and
 * password managers from autofilling it, which used to send real orders into the trap (₹0 voucher, code "undefined"). */
const honeypot = () => el('input',{tabindex:'-1',autocomplete:'off',name:'rp_trap_x',class:'hp','aria-hidden':'true','data-lpignore':'true','data-1p-ignore':'true','data-bwignore':'true','data-form-type':'other'});
function validPerson(name, phone, err){
  if (!name.value.trim()) { err.textContent = t('err_name'); name.focus(); return false; }
  if (digits(phone.value).length < 10) { err.textContent = t('err_phone'); phone.focus(); return false; }
  return true;
}

/* ---- booking */
function openBooking(w){
  const left = seatsLeft(w), c = loadContact();
  const name = el('input',{autocomplete:'name',value:c.name||''});
  const phone = el('input',{inputmode:'tel',autocomplete:'tel',value:c.phone||'',placeholder:'10-digit mobile'});
  const email = el('input',{type:'email',autocomplete:'email',value:c.email||'',placeholder:'you@example.com'});
  const seats = el('select',null, Array.from({length:Math.max(1,Math.min(6,left))},(_,i)=>el('option',{value:i+1},i+1)));
  const note = el('textarea',{placeholder:t('note_ph')});
  const code = el('input',{autocapitalize:'characters',placeholder:'e.g. GIFT-AB12C',style:'text-transform:uppercase'});
  const hp = honeypot();
  const codeMsg = el('div',{class:'meta'});
  let disc = 0, appliedCode = '';
  const sub = el('span'), discRow = el('div',{class:'sumrow',hidden:true}, el('span',null,t('discount')), el('span')), tot = el('strong');
  const err = el('div',{class:'err',role:'alert'});
  const msg = () => `Hi ${studioName()}! I'd like to book ${seats.value} seat(s) for "${w.title}" on ${fmtDay(w.date)} at ${fmtTime(w.start)}.\nName: ${name.value||'-'}\nPhone: ${phone.value||'-'}${code.value?'\nCode: '+code.value.toUpperCase():''}${note.value?'\nNote: '+note.value:''}`;
  const wa = el('a',{class:API?'btn btn-ghost btn-wa':'btn btn-primary',target:'_blank',rel:'noopener'},t('send_wa'));
  const sync = () => {
    const gross = w.price*Number(seats.value);
    if (appliedCode && code.value.trim().toUpperCase() !== appliedCode) { disc = 0; appliedCode = ''; codeMsg.textContent = ''; }
    sub.textContent = inr(gross); discRow.hidden = !disc; discRow.lastChild.textContent = '− '+inr(Math.min(disc,gross)); tot.textContent = inr(Math.max(0,gross-disc));
    const l = waLink(msg()); if (l) wa.href = l; wa.hidden = !l;
  };
  // WhatsApp booking needs the same name + 10-digit mobile as the Book button
  wa.addEventListener('click', e => { err.textContent = ''; if (!validPerson(name, phone, err)) { e.preventDefault(); return; } saveContact({name:name.value.trim(), phone:phone.value.trim()}); track('booking_whatsapp', {workshop:w.title}); });
  [name,phone,seats,note,code].forEach(i => i.addEventListener('input', sync));
  seats.addEventListener('change', () => { if (appliedCode) applyCode(); sync(); });
  async function applyCode(){
    const v = code.value.trim().toUpperCase(); if (!v) return;
    if (!API) { codeMsg.textContent = 'Mention the code in your WhatsApp message.'; return; }
    codeMsg.textContent = '…';
    try { const r = await api('checkCode',{code:v, amount:w.price*Number(seats.value)});
      if (r.ok) { disc = r.discount; appliedCode = v; codeMsg.textContent = '✓ '+r.label; } else { disc = 0; appliedCode = ''; codeMsg.textContent = r.message; }
    } catch { codeMsg.textContent = t('err_generic'); }
    sync();
  }
  const submit = el('button',{type:'submit',class:'btn btn-primary'},t('confirm'));
  const form = el('form',{novalidate:true,onsubmit:async e=>{
    e.preventDefault(); err.textContent='';
    if (!validPerson(name, phone, err)) return;
    saveContact({name:name.value.trim(), phone:phone.value.trim(), email:email.value.trim()});
    submit.disabled = true; submit.textContent = t('booking');
    try {
      const out = await api('book',{workshopId:w.id, name:name.value.trim(), phone:phone.value.trim(), email:email.value.trim(), seats:Number(seats.value), note:note.value.trim(), code:code.value.trim().toUpperCase(), website:hp.value});
      if (out.ok) { showBooked(w, Number(seats.value), out, email.value.trim()); load(); return; }
      err.textContent = out.message || t('err_generic');
      if (out.error==='full' || out.error==='not_found') load();
    } catch { err.textContent = t('err_generic'); }
    submit.disabled = false; submit.textContent = t('confirm');
  }},
    el('div',{class:'form'},
      field(t('name'), name, true), field(t('mobile'), phone), field(t('seats'), seats),
      field(t('email_opt'), email, true),
      el('label',{class:'full'}, t('code'), el('div',{class:'inline'}, code, el('button',{type:'button',class:'btn btn-ghost',onclick:applyCode},t('apply'))), codeMsg),
      field(t('note'), note, true), el('label',{class:'hp','aria-hidden':'true'},'Leave empty', hp)),
    el('div',{class:'summary'}, el('div',{class:'sumrow'}, el('span',null,t('subtotal')), sub), discRow, el('div',{class:'sumrow total-row'}, el('span',null,t('total')), tot)),
    el('p',{class:'incl-note',style:'margin:8px 0 0'}, wIncl(w).textContent),
    !API ? el('p',{class:'meta',style:'margin:10px 0 0'},'Send your booking on WhatsApp and the studio will confirm your seat.') : null,
    err,
    el('div',{class:'modal-foot'}, el('button',{type:'button',class:'btn btn-ghost',onclick:closeModal},t('close')), wa, API ? submit : null));
  sync();
  openModal(modal(el('div',{class:'cat'}, catName(w.category)), el('h2',null, wTitle(w)),
    el('div',{class:'meta'}, `${fmtDay(w.date)} · ${fmtTime(w.start)} · ${fmtDur(w.durationMins)} · ${t('seats_left',left,w.seats)}`), form));
}

/* How to pay: a QR to scan (computers), buttons that open GPay / PhonePe / Paytm with the amount filled in (phones),
 * and an "I've paid" box for the 12-digit UPI transaction ID, which is saved in the Sheet and emailed to the studio.
 * The studio still ticks Paid after checking the bank app; nothing is confirmed automatically. */
function payBlock(amount, note, waText, claim){
  const link = upiLink(amount, note), hi = S.lang==='hi';
  const wa = waLink(waText);
  const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const q = link ? link.slice(link.indexOf('?')) : '';
  const apps = link && isPhone() ? [
    ['GPay', (ios ? 'gpay://upi/pay' : 'tez://upi/pay') + q], ['PhonePe', 'phonepe://pay' + q], ['Paytm', 'paytmmp://pay' + q],
    ...(ios ? [] : [[hi ? 'कोई और UPI ऐप' : 'Other UPI app', link]])] : [];
  let claimBox = null;
  if (claim && API) {
    const utr = el('input',{inputmode:'numeric',maxlength:16,autocomplete:'off',placeholder:hi?'12 अंकों का UTR':'12-digit UTR, e.g. 412345678901'});
    const msg = el('div',{class:'meta',role:'status'});
    const btn = el('button',{type:'button',class:'btn btn-ghost btn-sm',onclick:async()=>{
      const v = utr.value.replace(/\D/g,''); msg.className = 'meta';
      if (v.length !== 12) { msg.className = 'err'; msg.textContent = hi?'UTR 12 अंकों का होता है। यह आपके UPI ऐप में इस भुगतान के अंदर मिलेगा।':'The UTR is 12 digits. You’ll find it in your UPI app, inside this payment.'; utr.focus(); return; }
      btn.disabled = true;
      try { const out = await api('paidClaim', {kind:claim.kind, id:claim.id, utr:v});
        if (out.ok) { claimBox.replaceChildren(el('div',{class:'pay-claimed'}, '✓ ', hi?'धन्यवाद! हम अपने बैंक ऐप में देखकर जल्द पुष्टि करेंगे।':'Thank you! We’ll check our bank app and confirm shortly.')); return; }
        msg.className = 'err'; msg.textContent = out.message || t('err_generic'); }
      catch { msg.className = 'err'; msg.textContent = t('err_generic'); } btn.disabled = false; }}, hi?'मैंने भुगतान कर दिया':'I’ve paid');
    claimBox = el('div',{class:'pay-claim'},
      el('div',{class:'meta',style:'font-weight:700;color:var(--ink)'}, hi?'भुगतान के बाद: UPI ट्रांज़ैक्शन ID (UTR) डालें':'After paying: enter the UPI transaction ID (UTR)'),
      el('div',{class:'pay-claim-row'}, utr, btn), msg);
  }
  return el('div',{class:'pay'},
    link ? el('div',{class:'pay-qr'}, qrSvg(link, 168)) : null,
    el('div',{class:'pay-text'},
      el('div',{class:'meta'}, t('to_pay')), el('div',{class:'pay-amt'}, inr(amount)),
      link ? el('div',{class:'meta',style:'margin:4px 0 10px'}, apps.length ? (hi?'अपना UPI ऐप चुनें, राशि पहले से भरी होगी':'Tap your UPI app; the amount is filled in') : t('scan_pay')) : null,
      apps.length ? el('div',{class:'pay-apps'}, apps.map(([n,h]) => el('a',{class:'btn btn-sm pay-app',href:h}, n))) : null,
      el('div',{class:'actions',style:'justify-content:flex-start'}, S.settings.upi ? copyChip(S.settings.upi) : null),
      claimBox,
      wa ? el('a',{class:'wa-link',href:wa,target:'_blank',rel:'noopener'}, (claimBox ? (hi?'या WhatsApp पर स्क्रीनशॉट भेजें':'Or send a screenshot on WhatsApp') : t('send_ss'))+' →') : null));
}
function showBooked(w, seats, out, email){
  const amount = Number(out.amount)||0;
  openModal(modal(
    el('div',{class:'eyebrow',style:'color:var(--deodar);opacity:1'},t('received')),
    el('h2',{style:'margin-top:6px'}, amount > 0 ? (S.lang==='hi'?'बस एक कदम: भुगतान करके सीट पक्की करें':'One last step: pay to confirm your seat') : t('see_you')),
    el('p',{class:'desc'}, `${wTitle(w)} · ${fmtDay(w.date)} · ${fmtTime(w.start)} · ${seats} × ${inr(w.price)}`),
    amount > 0 ? el('p',{class:'hold-note'}, S.lang==='hi'
      ? `आपकी सीट ${out.holdHours||24} घंटे के लिए रोकी गई है। इस बीच भुगतान न होने पर सीट दूसरों के लिए खुल जाती है।`
      : `Your seat is held for ${out.holdHours||24} hours. If payment doesn’t arrive by then, the seat is released for others.`) : null,
    el('p',{class:'incl-note'}, wIncl(w).textContent),
    el('div',{class:'total'}, el('span',null,t('booking_id')), el('span',{class:'confirm-id'}, out.id)),
    amount > 0 ? payBlock(amount, `${out.id} ${w.title}`.slice(0,60), `Hi! I booked ${seats} seat(s) for "${w.title}" on ${fmtDay(w.date)}. Booking ID ${out.id}. Sharing my UPI payment of ${inr(amount)}.`, {kind:'booking', id:out.id})
               : el('div',{class:'info',style:'margin-top:12px'}, t('nothing_to_pay')),
    email ? el('p',{class:'meta',style:'margin:12px 0 0'}, '✉ '+t('email_sent')) : el('p',{class:'meta',style:'margin:12px 0 0'}, t('screenshot')),
    el('div',{class:'modal-foot'},
      el('a',{class:'btn btn-ghost',href:calLink(w),target:'_blank',rel:'noopener'},'📅 '+t('add_cal')),
      el('button',{type:'button',class:'btn btn-primary',onclick:closeModal},t('done')))));
}

/* ---- waitlist */
/* "I'm interested": for workshops whose bookings haven't opened yet. Saved in the Waitlist tab as Type = Interested;
 * when bookings open, everyone who left an email gets a message automatically (Code.gs), and the studio can WhatsApp the rest. */
function openInterest(w){
  const hi = S.lang==='hi';
  const name = el('input',{autocomplete:'name'}), phone = el('input',{inputmode:'tel',autocomplete:'tel',placeholder:'10-digit mobile'});
  const email = el('input',{type:'email',autocomplete:'email',placeholder:'you@example.com'});
  const seats = el('select',null,[1,2,3,4,5,6].map(n=>el('option',{value:n},n)));
  const note = el('textarea',{maxlength:300,placeholder:hi?'कोई सवाल? जैसे बच्चे की उम्र, समय, समूह':'Any questions? e.g. child’s age, timing, a group booking'});
  const hp = honeypot(), err = el('div',{class:'err',role:'alert'});
  const send = el('button',{type:'submit',class:'btn btn-primary'}, hi?'मुझे बताइए':'Notify me');
  const opens = fmtDay(bookingOpens(w));
  openModal(modal(
    el('div',{class:'cat'}, catName(w.category)), el('h2',null, ...[wTitleNode(w)].flat()),
    el('div',{class:'meta'}, `${fmtDay(w.date)} · ${fmtTime(w.start)} · ${fmtDur(w.durationMins)}`),
    el('p',{class:'desc',style:'margin-top:10px'}, hi ? `बुकिंग ${opens} को खुलेगी। अपना विवरण छोड़िए, बुकिंग खुलते ही हम आपको सबसे पहले बताएँगे।` : `Bookings open on ${opens}. Leave your details and we’ll tell you first as soon as they do.`),
    el('form',{novalidate:true,onsubmit:async e=>{ e.preventDefault(); err.textContent='';
      if (!validPerson(name, phone, err)) return;
      const em = email.value.trim(); if (em && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { err.textContent = hi?'ईमेल सही नहीं लगता।':'That email doesn’t look right.'; email.focus(); return; }
      const jt = junkText(note.value); if (jt) { err.textContent = jt==='link' ? (hi?'कृपया लिंक न डालें।':'Please leave out links.') : (hi?'कृपया कुछ असली शब्द लिखिए, या खाली छोड़ दीजिए।':'Please write a few real words, or leave it empty.'); note.focus(); return; }
      if (!API) { const l = waLink(`Hi! I'm interested in "${w.title}" on ${fmtDay(w.date)}. Name: ${name.value}, phone: ${phone.value}, seats: ${seats.value}.`); if (l) window.open(l,'_blank','noopener'); closeModal(); return; }
      send.disabled = true;
      try { const r = await api('waitlist',{workshopId:w.id, kind:'interest', name:name.value.trim(), phone:phone.value.trim(), email:em, seats:Number(seats.value), note:note.value.trim(), website:hp.value});
        if (r.ok) { closeModal(); toast(hi?`धन्यवाद! बुकिंग खुलते ही (${opens}) हम आपको बताएँगे।`:`Thank you! We’ll let you know when bookings open on ${opens}.`); return; }
        err.textContent = r.message || t('err_generic');
      } catch { err.textContent = t('err_generic'); } send.disabled = false; }},
      el('div',{class:'form'}, field(t('name'),name,true), field(t('mobile'),phone), field(hi?'ईमेल (ज़रूरी नहीं)':'Email (optional)',email), field(t('seats'),seats), field(hi?'सवाल या नोट (ज़रूरी नहीं)':'Question or note (optional)',note,true), el('label',{class:'hp'},hp)),
      el('p',{class:'privacy-note'}, hi?'हम यह जानकारी सिर्फ़ इस कार्यशाला के बारे में बताने के लिए रखते हैं।':'We use these details only to tell you about this workshop. ', el('a',{href:'privacy.html'}, hi?'गोपनीयता नीति':'Privacy policy')),
      err, el('div',{class:'modal-foot'}, el('button',{type:'button',class:'btn btn-ghost',onclick:closeModal},t('close')), send))));
}
function openWaitlist(w){
  const c = loadContact();
  const name = el('input',{autocomplete:'name',value:c.name||''}), phone = el('input',{inputmode:'tel',value:c.phone||'',placeholder:'10-digit mobile'});
  const seats = el('select',null,[1,2,3,4].map(n=>el('option',{value:n},n))), hp = honeypot(), err = el('div',{class:'err',role:'alert'});
  const send = el('button',{type:'submit',class:'btn btn-primary'},t('waitlist'));
  const waText = () => `Hi! Please add me to the waitlist for "${w.title}" on ${fmtDay(w.date)}. Name: ${name.value}, phone: ${phone.value}, seats: ${seats.value}.`;
  openModal(modal(el('h2',null,t('waitlist')), el('p',{class:'desc'}, `${wTitle(w)} · ${fmtDay(w.date)}. We’ll message you if a seat opens up.`),
    el('form',{novalidate:true,onsubmit:async e=>{ e.preventDefault(); err.textContent='';
      if (!validPerson(name, phone, err)) return; saveContact({name:name.value.trim(), phone:phone.value.trim()});
      if (!API) { const l = waLink(waText()); if (l) window.open(l,'_blank','noopener'); closeModal(); return; }
      send.disabled = true;
      try { const r = await api('waitlist',{workshopId:w.id, name:name.value.trim(), phone:phone.value.trim(), seats:Number(seats.value), website:hp.value});
        if (r.ok) { closeModal(); toast('You’re on the waitlist. We’ll message you if a seat opens.'); return; } err.textContent = r.message || t('err_generic');
      } catch { err.textContent = t('err_generic'); } send.disabled = false; }},
      el('div',{class:'form'}, field(t('name'),name,true), field(t('mobile'),phone), field(t('seats'),seats), el('label',{class:'hp'},hp)), err,
      el('div',{class:'modal-foot'}, el('button',{type:'button',class:'btn btn-ghost',onclick:closeModal},t('close')), send))));
}

/* ---- quiz */
function openQuiz(){
  const ans = {};
  const Q = [
    {k:'who', q:S.lang==='hi'?'कौन आ रहा है?':'Who’s coming?', o:[['me',S.lang==='hi'?'सिर्फ़ मैं':'Just me'],['friends',S.lang==='hi'?'दोस्तों या साथी के साथ':'Me with friends or my partner'],['kid',S.lang==='hi'?'मेरा बच्चा (5 साल+)':'My child (ages 5+)'],['group',S.lang==='hi'?'एक ग्रुप, पार्टी या टीम':'A group, party or team']]},
    {k:'what', q:S.lang==='hi'?'क्या सबसे मज़ेदार लगता है?':'What sounds most fun?', o:[['Traditional Indian art',S.lang==='hi'?'पारंपरिक लोक डिज़ाइन':'Traditional folk patterns'],['Painting & drawing',S.lang==='hi'?'रंग और पेंटिंग':'Painting with colour'],['Candle making',S.lang==='hi'?'खुशबूदार मोमबत्तियाँ बनाना':'Making scented candles'],['Handicrafts',S.lang==='hi'?'कुछ काम की चीज़ बनाना':'Making something useful (bags, decor)'],['Mixed media & texture',S.lang==='hi'?'बनावट और प्रयोग':'Textures and experiments']]},
    {k:'exp', q:S.lang==='hi'?'कितना अनुभव है?':'How much experience do you have?', o:[['none',S.lang==='hi'?'बिल्कुल नहीं':'None at all'],['some',S.lang==='hi'?'थोड़ा बहुत':'A little'],['lots',S.lang==='hi'?'मैं पहले से बनाता/बनाती हूँ':'I already make art']]},
  ];
  const body = el('div'), hist = [];   // hist: the steps already answered, for the Back button
  const back = () => el('button',{type:'button',class:'quiz-back',onclick:()=>{ step(hist.pop()); }}, S.lang==='hi'?'← पीछे':'← Back');
  const step = i => {
    if (i >= Q.length) return result();
    const q = Q[i];
    if (q.k==='what' && (ans.who==='kid')) return step(i+2);
    body.replaceChildren(...[el('div',{class:'eyebrow',style:'color:var(--geru);opacity:1'}, `${i+1} / 3`), el('h2',{style:'margin:6px 0 16px'}, q.q),
      el('div',{class:'quiz-opts'}, q.o.map(([v,l]) => el('button',{type:'button',class:'quiz-opt'+(ans[q.k]===v?' on':''),onclick:()=>{ ans[q.k]=v; hist.push(i); step(i+1); }}, l))),
      hist.length ? el('div',{class:'quiz-nav'}, back()) : null].filter(Boolean));
  };
  const result = () => {
    const cat = ans.who==='kid' ? 'Kids' : (ans.what || 'Traditional Indian art');
    let pool = upcoming().filter(w => w.category===cat && w.status!=='cancelled');
    if (ans.who==='friends') { const sip = pool.find(w => /sip/i.test(w.title)) || upcoming().find(w => /sip/i.test(w.title)); if (sip) pool = [sip, ...pool.filter(x=>x!==sip)]; }
    const pick = pool.find(w => seatsLeft(w)>0) || pool[0];
    const th = THEMES[cat] || THEMES.default;
    body.replaceChildren(...[
      el('div',{class:'quiz-result',style:`--band:${th.band}`}, el('div',{class:'gift-motif','aria-hidden':'true',html:motif(th.motif)}),
        el('div',{class:'eyebrow'}, S.lang==='hi'?'आपके लिए':'Your match'), el('h2',null, catName(cat)), el('div',{class:'sub'}, S.lang==='hi'?th.subHi:th.sub)),
      pick ? el('div',{class:'quiz-pick'}, dateBox(pick), el('div',{style:'flex:1;min-width:0'}, el('b',null,wTitle(pick)), el('div',{class:'meta'}, `${fmtDay(pick.date)} · ${fmtTime(pick.start)} · ${inr(pick.price)}`)), bookOrWait(pick))
           : el('p',{class:'desc',style:'margin-top:14px'}, S.lang==='hi'?'अभी इसकी कोई तारीख तय नहीं है। WhatsApp पर पूछिए।':'No dates for this yet. Message us on WhatsApp and we’ll tell you first.'),
      ans.who==='group' ? el('p',{class:'desc',style:'margin-top:12px'}, S.lang==='hi'?'ग्रुप के लिए हम निजी सत्र भी रखते हैं।':'For groups we also run private sessions on a date that suits you. ', el('button',{type:'button',class:'quiz-link',onclick:openEnquiry}, el('b',null,t('enquire')+' →'))) : null,
      el('div',{class:'modal-foot'},
        back(),
        el('button',{type:'button',class:'btn btn-ghost',onclick:()=>{ Object.keys(ans).forEach(k=>delete ans[k]); hist.length = 0; step(0); }}, S.lang==='hi'?'फिर से':'Start again'),
        el('button',{type:'button',class:'btn btn-primary',onclick:()=>{ S.cat=cat; closeModal(); render(); document.getElementById('calendar').scrollIntoView({behavior:'smooth'}); }}, (S.lang==='hi'?'सभी देखें: ':'See all: ')+catName(cat)))].filter(Boolean));
  };
  step(0);
  openModal(modal(body));
}

/* ---- gift voucher & pass */
function openGift(kind){
  const st = S.settings, c = loadContact();
  const amounts = voucherList();
  const pp = Number(st.passPrice)||5000, pv = Number(st.passValue)||6000;
  let amount = amounts[1] || amounts[0];
  const amtBtns = el('div',{class:'chips',style:'margin:0'}, amounts.map(a => { const b = el('button',{type:'button',class:'chip','aria-pressed':a===amount,onclick:()=>{ amount=a; amtBtns.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b)); }}, inr(a)); return b; }));
  const forName = el('input',{placeholder:'e.g. Asha'}), message = el('textarea',{placeholder:'Happy birthday! Go make something beautiful.'});
  const name = el('input',{autocomplete:'name',value:c.name||''}), phone = el('input',{inputmode:'tel',value:c.phone||''}), email = el('input',{type:'email',value:c.email||''});
  const hp = honeypot(), err = el('div',{class:'err',role:'alert'}), send = el('button',{type:'submit',class:'btn btn-primary'}, t('buy'));
  const isPass = kind==='pass';
  openModal(modal(
    el('div',{class:'eyebrow',style:'color:var(--geru);opacity:1'}, isPass ? t('pass') : t('voucher')),
    el('h2',{style:'margin-top:4px'}, isPass ? `${inr(pp)} → ${inr(pv)}` : (S.lang==='hi'?'किसी को कला का उपहार दें':'Give someone an afternoon of art')),
    el('p',{class:'desc'}, isPass ? t('pass_d',inr(pp),inr(pv)) : t('voucher_d')),
    el('form',{novalidate:true,onsubmit:async e=>{ e.preventDefault(); err.textContent='';
      if (!validPerson(name, phone, err)) return; saveContact({name:name.value.trim(), phone:phone.value.trim(), email:email.value.trim()});
      const payload = {kind, amount, forName:forName.value.trim(), message:message.value.trim(), name:name.value.trim(), phone:phone.value.trim(), email:email.value.trim(), website:hp.value};
      if (!API) { const l = waLink(`Hi! I'd like to buy a ${isPass?'workshop pass':'gift voucher of '+inr(amount)}${payload.forName?' for '+payload.forName:''}. Name: ${payload.name}, phone: ${payload.phone}.`); if (l) window.open(l,'_blank','noopener'); closeModal(); return; }
      send.disabled = true;
      try { const r = await api('voucher', payload); if (r.ok) { showVoucher(r, payload); return; } err.textContent = r.message || t('err_generic'); }
      catch { err.textContent = t('err_generic'); } send.disabled = false; }},
      el('div',{class:'form'},
        isPass ? null : el('div',{class:'full'}, el('div',{class:'meta',style:'font-weight:700;margin-bottom:6px'}, S.lang==='hi'?'राशि':'Amount'), amtBtns),
        isPass ? null : field(S.lang==='hi'?'किसके लिए':'For (their name)', forName),
        isPass ? null : field(S.lang==='hi'?'संदेश':'Message on the card', message, true),
        field(t('name'), name, true), field(t('mobile'), phone), field(S.lang==='hi'?'ईमेल (कार्ड यहाँ भेजेंगे)':'Email (we’ll send the card here)', email), el('label',{class:'hp'},hp)),
      err, el('div',{class:'modal-foot'}, el('button',{type:'button',class:'btn btn-ghost',onclick:closeModal},t('close')), send))));
}
/* After an order the buyer sees an order number, a preview with the code hidden, and how to pay. The real card
 * (with its code) is given only after the studio ticks Paid: via "Get my gift card" or the ?giftcard= link. */
function showVoucher(r, p){
  const hi = S.lang==='hi', ref = r.ref || '';
  const canvas = el('canvas',{width:'1200',height:'680',class:'voucher-canvas'});
  drawVoucher(canvas, {kind:r.kind, value:r.value, code:''}, p, true);
  openModal(modal(
    el('div',{class:'eyebrow',style:'color:var(--deodar);opacity:1'}, hi?'ऑर्डर मिल गया':'Order received'),
    el('h2',{style:'margin-top:6px'}, hi?'अब UPI से भुगतान करें':'Now pay by UPI'),
    ref ? el('div',{class:'gc-ref'}, el('span',{class:'meta'}, hi?'ऑर्डर नंबर':'Order number'), copyChip(ref)) : null,
    payBlock(r.price, `${ref || r.code} ${r.kind}`, `Hi! I ordered a ${r.kind} (${inr(r.value)})${ref?', order '+ref:''}. Sharing my UPI payment of ${inr(r.price)}.`, ref ? {kind:'voucher', id:ref} : null),
    el('p',{class:'desc gc-next'}, hi
      ? `भुगतान की पुष्टि होते ही हम आपका गिफ़्ट कार्ड (कोड के साथ) ${p.email?'ईमेल और ':''}WhatsApp पर भेज देंगे।`
      : `As soon as the studio confirms your payment, we’ll send your gift card, with its code, to ${p.email?'your email and ':''}WhatsApp.`),
    el('div',{class:'gc-preview'}, el('span',{class:'gc-stamp'}, hi?'प्रीव्यू · भुगतान के बाद कोड':'Preview · code after payment'), canvas),
    el('div',{class:'modal-foot'}, el('button',{type:'button',class:'btn btn-ghost',onclick:closeModal},t('done')))), 'wide');
}
function openGiftCard(prefRef, prefPhone){
  const hi = S.lang==='hi';
  const ref = el('input',{value:prefRef||'',autocapitalize:'characters',placeholder:'V-1A2B3C',style:'text-transform:uppercase'});
  const phone = el('input',{inputmode:'tel',autocomplete:'tel',placeholder:'10-digit mobile',value:prefPhone||''});
  const err = el('div',{class:'err',role:'alert'});
  const go = el('button',{type:'button',class:'btn btn-primary',onclick:async()=>{
    err.textContent = '';
    if (!ref.value.trim()) { err.textContent = hi?'ऑर्डर नंबर डालें।':'Please enter your order number.'; ref.focus(); return; }
    if (digits(phone.value).length < 10) { err.textContent = t('err_phone'); phone.focus(); return; }
    go.disabled = true;
    try { const r = await api('giftCard', {ref:ref.value.trim().toUpperCase(), phone:phone.value.trim()});
      if (r.ok) { showGiftCard(r); return; } err.textContent = r.message || t('err_generic'); }
    catch { err.textContent = t('err_generic'); } go.disabled = false; }}, hi?'कार्ड दिखाएँ':'Show my card');
  openModal(modal(
    el('div',{class:'eyebrow'}, hi?'गिफ़्ट कार्ड':'Gift card'),
    el('h2',{style:'margin-top:6px'}, hi?'मेरा गिफ़्ट कार्ड':'Get my gift card'),
    el('p',{class:'desc'}, hi?'ऑर्डर नंबर और वही मोबाइल नंबर डालें जो ऑर्डर करते समय दिया था। भुगतान की पुष्टि के बाद कार्ड यहाँ दिखेगा।':'Enter your order number and the mobile number you ordered with. Your card appears here once your payment is confirmed.'),
    el('div',{class:'form'}, field(hi?'ऑर्डर नंबर':'Order number', ref), field(t('mobile'), phone)),
    err, el('div',{class:'modal-foot'}, el('button',{type:'button',class:'btn btn-ghost',onclick:closeModal},t('close')), go)));
  if (prefRef && digits(prefPhone||'').length >= 10) go.click();   // link from the studio: open the card straight away
}
function showGiftCard(r){
  const hi = S.lang==='hi';
  const canvas = el('canvas',{width:'1200',height:'680',class:'voucher-canvas'});
  drawVoucher(canvas, r, {forName:r.forName, message:r.message});
  const save = el('button',{type:'button',class:'btn btn-primary',onclick:()=>canvas.toBlob(b=>{ const a = el('a',{href:URL.createObjectURL(b),download:`${r.code}.png`}); document.body.append(a); a.click(); a.remove(); })}, hi?'कार्ड सेव करें':'Save the card');
  openModal(modal(
    el('div',{class:'eyebrow',style:'color:var(--deodar);opacity:1'}, hi?'भुगतान की पुष्टि हो गई':'Payment confirmed'),
    el('h2',{style:'margin-top:6px'}, r.code),
    el('p',{class:'desc'}, (hi?'किसी भी कार्यशाला की बुकिंग में यह कोड डालें। बाकी राशि: ':'Enter this code when booking any workshop. Balance: ') + inr(r.balance)),
    canvas,
    el('div',{class:'modal-foot'}, save, el('button',{type:'button',class:'btn btn-ghost',onclick:closeModal},t('done')))), 'wide');
}
function drawVoucher(cv, r, p, masked){
  const x = cv.getContext('2d'), W = cv.width, H = cv.height;
  x.fillStyle = r.kind==='Workshop pass' ? '#2c5a50' : '#9b3a22'; x.fillRect(0,0,W,H);
  const img = new Image(); img.onload = () => { x.globalAlpha = .18; x.drawImage(img, W-560, -120, 820, 820); x.globalAlpha = 1; text(); };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(MOTIFS[r.kind==='Workshop pass'?'block':'aipan']().replace(/currentColor/g,'#ffffff'));
  function text(){
    x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
    x.font = '700 26px "Hanken Grotesk", sans-serif'; x.fillText((studioName() + ' · ' + (r.kind || 'Gift voucher')).toUpperCase(), 70, 100);
    x.font = '800 140px "Bricolage Grotesque", sans-serif'; x.fillText(inr(r.value), 64, 270);
    x.font = 'italic 48px "Instrument Serif", serif';
    x.fillText(p.forName ? `for ${p.forName}` : 'to spend on any workshop', 70, 345);
    if (p.message){ x.font = '500 28px "Hanken Grotesk", sans-serif'; wrap(p.message, 70, 410, 640, 38, 3); }
    x.fillStyle = '#fffaf2'; roundRect(70, H-170, 470, 100, 20); x.fill();
    x.fillStyle = '#1f1a17'; x.font = '700 20px "Hanken Grotesk", sans-serif'; x.fillText('CODE', 98, H-128);
    if (masked) { x.fillStyle = '#8a7f76'; x.font = '700 30px "Hanken Grotesk", sans-serif'; x.fillText('Shown after payment', 98, H-90); }
    else { x.font = '800 44px "Bricolage Grotesque", sans-serif'; x.fillText(r.code, 98, H-86); }
    x.fillStyle = '#fff'; x.font = '600 24px "Hanken Grotesk", sans-serif'; x.fillText('Book at ' + siteUrl().replace(/^https?:\/\//,'').replace(/\/$/,''), 580, H-100);
  }
  function wrap(s, X, Y, maxW, lh, maxLines){ const words = s.split(/\s+/); let line = '', n = 0; for (const w of words){ const tst = line ? line+' '+w : w; if (x.measureText(tst).width > maxW && line){ x.fillText(line, X, Y + n*lh); line = w; if (++n >= maxLines) return; } else line = tst; } if (line) x.fillText(line, X, Y + n*lh); }
  function roundRect(X,Y,w,h,rad){ x.beginPath(); x.moveTo(X+rad,Y); x.arcTo(X+w,Y,X+w,Y+h,rad); x.arcTo(X+w,Y+h,X,Y+h,rad); x.arcTo(X,Y+h,X,Y,rad); x.arcTo(X,Y,X+w,Y,rad); x.closePath(); }
}

/* ---- review */
function openReview(){
  const c = loadContact();
  const name = el('input',{autocomplete:'name',value:c.name||''});
  const titles = [...new Set(S.workshops.map(w=>w.title))];
  const ws = el('select',null, el('option',{value:''}, '—'), titles.map(x=>el('option',{value:x},x)), el('option',{value:'Other'},'Other'));
  let rating = 5;
  const stars = el('div',{class:'star-pick',role:'radiogroup','aria-label':'Rating'}, [1,2,3,4,5].map(n => el('button',{type:'button',role:'radio','aria-checked':n===5,'aria-label':`${n} stars`,onclick:()=>{ rating=n; paint(); }},'★')));
  const paint = () => [...stars.children].forEach((b,i)=>{ b.classList.toggle('on', i<rating); b.setAttribute('aria-checked', i+1===rating); });
  paint();
  const text = el('textarea',{placeholder:S.lang==='hi'?'आपको क्या अच्छा लगा?':'What did you make? What did you enjoy?'}), hp = honeypot(), err = el('div',{class:'err',role:'alert'});
  const send = el('button',{type:'submit',class:'btn btn-primary'}, S.lang==='hi'?'भेजें':'Send review');
  openModal(modal(el('h2',null,t('write_review')),
    el('form',{novalidate:true,onsubmit:async e=>{ e.preventDefault(); err.textContent='';
      if (!name.value.trim()) { err.textContent = t('err_name'); return; }
      if (text.value.trim().length < 5) { err.textContent = S.lang==='hi'?'कुछ शब्द लिखिए।':'Please write a few words.'; return; }
      if (!API) { const l = waLink(`Review (${rating}/5) from ${name.value}: ${text.value}`); if (l) window.open(l,'_blank','noopener'); closeModal(); return; }
      send.disabled = true;
      try { const r = await api('review',{name:name.value.trim(), workshop:ws.value, rating, review:text.value.trim(), website:hp.value});
        if (r.ok) { closeModal(); toast(S.lang==='hi'?'धन्यवाद! समीक्षा जल्द दिखेगी।':'Thank you! Your review will appear once the studio approves it.'); return; } err.textContent = r.message || t('err_generic');
      } catch { err.textContent = t('err_generic'); } send.disabled = false; }},
      el('div',{class:'form'}, field(t('name'),name), field(S.lang==='hi'?'कार्यशाला':'Workshop', ws), el('div',{class:'full'}, stars), field(S.lang==='hi'?'आपकी समीक्षा':'Your review', text, true), el('label',{class:'hp'},hp)),
      err, el('div',{class:'modal-foot'}, el('button',{type:'button',class:'btn btn-ghost',onclick:closeModal},t('close')), send))));
}

/* ---- group enquiry */
function openEnquiry(){
  const c = loadContact();
  const name = el('input',{autocomplete:'name',value:c.name||''}), phone = el('input',{inputmode:'tel',value:c.phone||''}), email = el('input',{type:'email',value:c.email||''});
  const org = el('input',{placeholder:'School, company or occasion'}), people = el('input',{type:'number',min:'1',value:'10'}), date = el('input',{type:'date'});
  const type = el('select',null, ['Birthday party','Kitty party / friends','Bachelorette','School visit','Corporate / team offsite','Other'].map(x=>el('option',{value:x},x)));
  const message = el('textarea',{placeholder:'Which workshop are you interested in? At the studio or at your venue?'}), hp = honeypot(), err = el('div',{class:'err',role:'alert'});
  const send = el('button',{type:'submit',class:'btn btn-primary'},t('enquire'));
  openModal(modal(el('h2',null,t('groups_h')), el('p',{class:'desc'},t('groups_d')),
    el('form',{novalidate:true,onsubmit:async e=>{ e.preventDefault(); err.textContent='';
      if (!validPerson(name, phone, err)) return; saveContact({name:name.value.trim(), phone:phone.value.trim(), email:email.value.trim()});
      const d = {name:name.value.trim(), phone:phone.value.trim(), email:email.value.trim(), org:org.value.trim(), type:type.value, people:people.value, date:date.value, message:message.value.trim(), website:hp.value};
      if (!API) { const l = waLink(`Hi! Group enquiry: ${d.type} for ${d.people} people${d.date?' on '+d.date:''}. ${d.message} — ${d.name}, ${d.phone}`); if (l) window.open(l,'_blank','noopener'); closeModal(); return; }
      send.disabled = true;
      try { const r = await api('enquiry', d); if (r.ok) { closeModal(); toast(S.lang==='hi'?'धन्यवाद! हम जल्द संपर्क करेंगे।':'Thank you! The studio will get back to you soon.'); return; } err.textContent = r.message || t('err_generic'); }
      catch { err.textContent = t('err_generic'); } send.disabled = false; }},
      el('div',{class:'form'}, field(t('name'),name,true), field(t('mobile'),phone), field('Email',email), field('Occasion',type), field('People',people),
        field('Organisation',org), field('Preferred date',date), field(t('note'),message,true), el('label',{class:'hp'},hp)),
      err, el('div',{class:'modal-foot'}, el('button',{type:'button',class:'btn btn-ghost',onclick:closeModal},t('close')), send))));
}


/* ===================================================== WhatsApp button */
function waButton(){
  let b = document.getElementById('waFloat');
  const link = waLink(S.lang==='hi' ? `नमस्ते ${studioName()}! मुझे एक कार्यशाला के बारे में पूछना है।` : `Hi ${studioName()}! I have a question about your workshops.`);
  if (!link) { if (b) b.remove(); return; }
  if (!b) {
    b = el('a',{id:'waFloat',class:'wa-float',target:'_blank',rel:'noopener'},
      el('span',{class:'wa-icon','aria-hidden':'true',html:'<svg viewBox="0 0 32 32" width="28" height="28"><path fill="#fff" d="M16 4C9.4 4 4 9 4 15.2c0 3.2 1.4 6 3.7 8.1L6.6 28l4.9-2.4c1.4.4 2.9.7 4.5.7 6.6 0 12-5 12-11.1S22.6 4 16 4z"/><circle cx="11" cy="15.4" r="1.7" fill="#1fa855"/><circle cx="16" cy="15.4" r="1.7" fill="#1fa855"/><circle cx="21" cy="15.4" r="1.7" fill="#1fa855"/></svg>'}),
      el('span',{class:'wa-label'}));
    document.body.append(b);
  }
  b.href = link;
  b.setAttribute('aria-label', S.lang==='hi' ? 'WhatsApp पर पूछें' : 'Ask us on WhatsApp');
  b.querySelector('.wa-label').textContent = S.lang==='hi' ? 'पूछें' : 'Ask us';
  watchHeroActions(b);
}
/* On phones the floating button sits on top of the hero buttons: tuck it away until they scroll off screen. */
let waIO = null;
function watchHeroActions(b){
  if (!('IntersectionObserver' in window)) return;
  if (waIO) waIO.disconnect();
  const row = document.querySelector('.hero-actions');
  if (!row) { b.classList.remove('wa-away'); return; }
  waIO = new IntersectionObserver(es => es.forEach(e => b.classList.toggle('wa-away', e.isIntersecting)), {threshold:0});
  waIO.observe(row);
}

/* ================================================================== FAQ */
function faqItems(st){
  const hi = S.lang==='hi';
  const addr = st.address ? (hi ? `हमारा स्टूडियो ${st.address} पर है।` : `The studio is at ${st.address}.`) : '';
  const parking = st.parking || (hi ? 'पार्किंग और रास्ते के लिए हमें WhatsApp करें।' : 'Message us on WhatsApp for directions and parking.');
  const cancel = st.cancelPolicy || (hi
    ? 'कार्यशाला से 48 घंटे पहले तक आप तारीख मुफ़्त में बदल सकते हैं। उसके बाद पैसे वापस नहीं होते, लेकिन आप अपनी जगह किसी दोस्त को भेज सकते हैं।'
    : 'You can move to another date for free up to 48 hours before the workshop. After that we can’t refund, but you’re welcome to send a friend in your place.');
  return hi ? [
    ['क्या पहले से कला आनी चाहिए?','बिल्कुल नहीं। हर कार्यशाला शुरुआत से होती है और कलाकार हर कदम पर साथ रहती हैं।'],
    ['कीमत में क्या शामिल है?','सारी सामग्री: रंग, कैनवास, मोम, ब्रश, एप्रन। आप अपनी बनाई चीज़ घर ले जाते हैं।'],
    ['क्या पहनकर आएँ?','आरामदायक कपड़े जिन पर थोड़ा रंग लग जाए तो चिंता न हो। एप्रन हम देते हैं।'],
    ['बच्चे किस उम्र से आ सकते हैं?','हर कार्यशाला 5 साल और उससे ऊपर के लिए है, कोई ऊपरी उम्र सीमा नहीं। मोमबत्ती बनाने में बच्चों के साथ माता-पिता ज़रूरी हैं।'],
    ['भुगतान कैसे करें?','UPI से। बुकिंग के बाद GPay, PhonePe या Paytm पर टैप करें (राशि पहले से भरी होगी) या QR कोड स्कैन करें। फिर 12 अंकों का UPI ट्रांज़ैक्शन ID डालें ताकि हम जल्दी मिला सकें। भुगतान मिलते ही सीट पक्की।'],
    ['बुकिंग कब खुलती है?','हर कार्यशाला से दो हफ़्ते पहले। उससे पहले “मुझे रुचि है” पर टैप करें, बुकिंग खुलते ही हम बता देंगे।'],
    ['क्या कार्यशाला उपहार में दे सकते हैं?','हाँ। “उपहार” सेक्शन में किसी भी राशि का गिफ़्ट वाउचर लें। भुगतान के बाद हम कोड वाला गिफ़्ट कार्ड ईमेल कर देते हैं, जो किसी भी कार्यशाला में चलता है।'],
    ['क्या बुकिंग रद्द या बदल सकते हैं?', cancel],
    ['स्टूडियो कहाँ है? पार्किंग है?', `${addr} ${parking}`.trim()],
    ['ग्रुप या पार्टी के लिए?','हाँ! जन्मदिन, किटी पार्टी, स्कूल और ऑफ़िस टीम के लिए 8 लोगों से निजी सत्र रखते हैं। नीचे “पूछताछ भेजें” दबाइए।'],
    ['कलाकृति कब घर ले जा सकते हैं?','ज़्यादातर चीज़ें उसी दिन। टेक्सचर आर्ट को सूखने में एक दिन लग सकता है; हम बता देंगे।'],
    ...(commissionsOpen() ? [['क्या आप मेरे लिए कस्टम पेंटिंग बनाती हैं?','हाँ! “मेरे लिए कुछ पेंट कीजिए” में अपना आइडिया और एक फ़ोटो भेजें। 2 दिन में दाम और समय बता देंगे। काम शुरू होने पर 50% अग्रिम लिया जाता है।']] : []),
  ] : [
    ['Do I need any art experience?','Not at all. Every workshop starts from the basics, and the artist guides you step by step.'],
    ['What’s included in the price?','All materials: paints, canvas, wax, brushes and aprons. You take home what you make.'],
    ['What should I wear?','Comfortable clothes you don’t mind getting a little paint or wax on. We provide aprons.'],
    ['How old do kids need to be?','Every workshop is for ages 5 and up, with no upper age limit. For candle making, children need a parent with them.'],
    ['How do I pay?','By UPI. After you book, tap GPay, PhonePe or Paytm (the amount is filled in) or scan the QR code. Then type the 12-digit UPI transaction ID so we can match it quickly. Your seat is confirmed once the payment arrives.'],
    ['When do bookings open?','Two weeks before each workshop. Before that, tap “I’m interested” and we’ll tell you the day bookings open.'],
    ['Can I gift a workshop?','Yes. Buy a gift voucher for any amount in the Gift section. Once you’ve paid, we email you the gift card with its code, and it works for any workshop.'],
    ['Can I cancel or change my date?', cancel],
    ['Where is the studio? Is there parking?', `${addr} ${parking}`.trim()],
    ['Can I book for a group or party?','Yes! We run private sessions for birthdays, kitty parties, schools and office teams, from 8 people. Use “Send an enquiry” below.'],
    ['When can I take my artwork home?','Most pieces go home the same day. Texture art can need a day to dry; we’ll let you know.'],
    ...(commissionsOpen() ? [['Can I order a custom painting?','Yes! Use “Paint something for me” to share your idea and a reference photo. You’ll get a price and timeline within 2 days. A 50% advance starts the work.']] : []),
  ];
}
function faqSection(st){
  return el('section',{class:'block faq',id:'faq'},
    el('div',{class:'block-head'}, el('div',null, el('h2',null, S.lang==='hi'?'कार्यशाला FAQ':'Workshop FAQs'),
      el('p',{class:'desc'}, S.lang==='hi'?'जवाब नहीं मिला? WhatsApp पर पूछिए।':'Didn’t find your answer? Ask us on WhatsApp.'))),
    el('div',{class:'faq-list'}, faqItems(st).map(([q,a],i) => el('details',{class:'faq-item',open:i===0},
      el('summary',null, el('span',null,q), el('span',{class:'faq-plus','aria-hidden':'true'},'+')), el('p',null,a)))));
}

/* ====================================================== festival banner */
// Dates checked for 2026–27. Add new years here (or ask Claude) when they come up.
const FESTIVALS = [
  {key:'diwali', date:'2026-11-08', before:21, after:1, deco:'diya', bg:'#1f1633', accent:'#f2b544',
   en:{eyebrow:'Diwali special', title:'Diwali Diya & Candle Workshop', sub:'Paint your own diyas and pour scented candles to light up your home this Diwali.', cta:'Book your Diwali workshop'},
   hi:{eyebrow:'दिवाली विशेष', title:'दिवाली दीया और मोमबत्ती कार्यशाला', sub:'इस दिवाली अपने हाथों से दीये रंगिए और खुशबूदार मोमबत्तियाँ बनाइए।', cta:'दिवाली कार्यशाला बुक करें'},
   match:/diya|diwali|candle/i, cat:'Candle making'},
  {key:'christmas', date:'2026-12-25', before:24, after:1, deco:'ornaments', bg:'#173528', accent:'#e8c46a',
   en:{eyebrow:'Christmas special', title:'Christmas Ornament Painting', sub:'Paint wooden ornaments and decorate a clear bauble to take home. Sun 20 & Fri 25 Dec, ₹700 with all materials.', cta:'See Christmas workshops'},
   hi:{eyebrow:'क्रिसमस विशेष', title:'क्रिसमस ऑर्नामेंट पेंटिंग', sub:'लकड़ी के ऑर्नामेंट रंगिए और एक पारदर्शी बॉबल सजाइए, घर ले जाने के लिए। रवि 20 और शुक्र 25 दिसंबर, ₹700, सारी सामग्री सहित।', cta:'क्रिसमस कार्यशालाएँ देखें'},
   match:/christmas|xmas|ornament/i, cat:'Handicrafts'},
  {key:'holi', date:'2027-03-22', before:21, after:1, deco:'gulal', bg:'#3b1e4d', accent:'#ffd23f',
   en:{eyebrow:'Holi special', title:'Holi Colour Splash Painting', sub:'Celebrate the festival of colours with a bright, messy, joyful painting session.', cta:'Book a Holi session'},
   hi:{eyebrow:'होली विशेष', title:'होली रंग-बिरंगी पेंटिंग', sub:'रंगों के त्योहार को एक चटक, मज़ेदार पेंटिंग सत्र के साथ मनाइए।', cta:'होली सत्र बुक करें'},
   match:/holi|colour|color/i, cat:'Painting & drawing'},
  {key:'rakhi', date:'2027-08-17', before:21, after:1, deco:'rakhi', bg:'#4a1d2c', accent:'#f0a8c0',
   en:{eyebrow:'Raksha Bandhan special', title:'Make a Rakhi, Gift an Experience', sub:'Craft a handmade rakhi together, or gift your sibling an art workshop voucher.', cta:'Gift a workshop'},
   hi:{eyebrow:'रक्षाबंधन विशेष', title:'राखी बनाइए, अनुभव उपहार में दीजिए', sub:'साथ मिलकर हाथ से राखी बनाइए, या भाई-बहन को कला कार्यशाला का वाउचर दीजिए।', cta:'वर्कशॉप उपहार दें'},
   match:/rakhi|raksha/i, cat:'Handicrafts', gift:true},
];
function activeFestival(){
  const force = new URLSearchParams(location.search).get('festival');
  if (force) return FESTIVALS.find(f => f.key===force) || null;
  const today = parseD(todayISO());
  return FESTIVALS.find(f => { const d = parseD(f.date), diff = Math.round((d - today)/864e5); return diff <= f.before && diff >= -f.after; }) || null;
}
function festivalDeco(kind){
  if (kind==='diya') return Array.from({length:5},(_,i)=>`<g class="diya" style="--d:${(i*0.37).toFixed(2)}s" transform="translate(${40+i*90} 0)">
      <ellipse class="glow" cx="30" cy="34" rx="34" ry="34" fill="url(#fglow)"/>
      <path class="flame" d="M30 14 C38 26 38 34 30 42 C22 34 22 26 30 14Z" fill="#ffcf5a"/><path d="M30 26 C34 32 34 36 30 41 C26 36 26 32 30 26Z" fill="#fff3c4"/>
      <path d="M2 46 Q30 72 58 46 Z" fill="#c4582b"/><path d="M2 46 Q30 52 58 46" fill="none" stroke="#f2b544" stroke-width="2.5"/>
      <circle cx="16" cy="54" r="2.5" fill="#f2b544"/><circle cx="30" cy="58" r="2.5" fill="#f2b544"/><circle cx="44" cy="54" r="2.5" fill="#f2b544"/></g>`).join('');
  if (kind==='gulal') { const c=['#ff4f8b','#ffd23f','#3ec7e0','#7cdb5a','#ff8a3d','#b46cff']; let s=''; for (let i=0;i<16;i++){ const x=20+((i*73)%440), y=10+((i*37)%60), r=8+((i*13)%16); s+=`<circle class="puff" style="--d:${(i*.2).toFixed(1)}s" cx="${x}" cy="${y}" r="${r}" fill="${c[i%6]}" opacity=".85"/>`; } return s; }
  if (kind==='rakhi') return `<path d="M0 40 C120 20 340 60 480 38" stroke="#f0a8c0" stroke-width="5" fill="none"/>${[0,1,2,3,4,5,6,7].map(k=>`<ellipse cx="${240+28*Math.cos(k*Math.PI/4)}" cy="${40+28*Math.sin(k*Math.PI/4)}" rx="16" ry="9" transform="rotate(${k*45} ${240+28*Math.cos(k*Math.PI/4)} ${40+28*Math.sin(k*Math.PI/4)})" fill="#ffcf5a"/>`).join('')}<circle cx="240" cy="40" r="17" fill="#e2445c"/><circle cx="240" cy="40" r="7" fill="#fff3c4"/>`;
  if (kind==='ornaments') {   // Christmas: baubles hanging on strings from the top of the banner, gently swinging
    const items = [
      {x:22, len:34, r:13, c:'#d6453d', band:'#f6d77a'}, {x:62, len:70, r:16, c:'#e8c46a', band:'#ffffff', star:true},
      {x:104, len:22, r:12, c:'#3aa48e', band:'#f6d77a'}, {x:146, len:56, r:18, c:'#f4efe6', band:'#d6453d'},
      {x:190, len:30, r:13, c:'#5b8bd9', band:'#ffffff'}, {x:232, len:78, r:15, c:'#d6453d', band:'#e8c46a', star:true},
      {x:274, len:40, r:12, c:'#e8c46a', band:'#3aa48e'}];
    let s = items.map((o,i) => { const cy = o.len + o.r + 6;
      if (o.star) return `<g class="swing" style="--d:${(i*.45).toFixed(2)}s;transform-origin:${o.x}px 0px">
        <line x1="${o.x}" y1="-4" x2="${o.x}" y2="${o.len}" stroke="#e8c46a" stroke-width="1.2" opacity=".8"/>
        <path transform="translate(${o.x} ${o.len + o.r}) scale(${o.r/10})" d="M0 -11 L3 -3.5 L11 -3.5 L4.6 1.5 L7 9.5 L0 4.8 L-7 9.5 L-4.6 1.5 L-11 -3.5 L-3 -3.5Z" fill="${o.c}" stroke="#fff6d6" stroke-width=".8"/></g>`;
      return `<g class="swing" style="--d:${(i*.45).toFixed(2)}s;transform-origin:${o.x}px 0px">
        <line x1="${o.x}" y1="-4" x2="${o.x}" y2="${o.len}" stroke="#e8c46a" stroke-width="1.2" opacity=".8"/>
        <rect x="${o.x-4}" y="${o.len}" width="8" height="6" rx="1.5" fill="#e8c46a"/>
        <circle cx="${o.x}" cy="${cy}" r="${o.r}" fill="${o.c}"/>
        <path d="M${o.x-o.r} ${cy} Q${o.x} ${cy+o.r*.55} ${o.x+o.r} ${cy}" fill="none" stroke="${o.band}" stroke-width="2.4" opacity=".9"/>
        <circle cx="${o.x-o.r*.45}" cy="${cy-o.r*.2}" r="1.6" fill="${o.band}"/><circle cx="${o.x}" cy="${cy-o.r*.35}" r="1.6" fill="${o.band}"/><circle cx="${o.x+o.r*.45}" cy="${cy-o.r*.2}" r="1.6" fill="${o.band}"/>
        <ellipse cx="${o.x-o.r*.4}" cy="${cy-o.r*.45}" rx="${o.r*.28}" ry="${o.r*.18}" fill="#fff" opacity=".45" transform="rotate(-30 ${o.x-o.r*.4} ${cy-o.r*.45})"/></g>`; }).join('');
    for (let i=0;i<9;i++){ const x=10+((i*67)%290), y=22+((i*41)%100); s+=`<path class="twinkle" style="--d:${(i*.3).toFixed(1)}s" transform="translate(${x} ${y}) scale(.5)" d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6Z" fill="#f6e7b0"/>`; }
    return s;
  }
  if (kind==='star') { let s=''; for (let i=0;i<14;i++){ const x=20+((i*71)%450), y=8+((i*29)%64), r=3+(i%3)*2; s+=`<path class="twinkle" style="--d:${(i*.27).toFixed(2)}s" transform="translate(${x} ${y}) scale(${r/6})" d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6Z" fill="#fff6d8"/>`; } return s; }
  return '';
}
function festivalBanner(){
  const f = activeFestival(); if (!f) return null;
  try { if (sessionStorage.getItem('rp-fest-hide')===f.key) return null; } catch {}
  const w = (S.lang==='hi' ? f.hi : f.en), days = Math.round((parseD(f.date) - parseD(todayISO()))/864e5);
  const pick = upcoming().find(x => f.match.test(x.title) && seatsLeft(x)>0) || upcoming().find(x => x.category===f.cat && seatsLeft(x)>0);
  const go = () => {
    if (pick) return bookOrInterest(pick);
    if (f.gift) { document.getElementById('gift')?.scrollIntoView({behavior:'smooth'}); return; }
    const l = waLink(`Hi ${studioName()}! I'm interested in your ${f.en.title}. When is the next one?`); if (l) window.open(l,'_blank','noopener');
  };
  const when = days > 1 ? (S.lang==='hi' ? `${days} दिन बाकी` : `${days} days to go`) : days === 1 ? (S.lang==='hi' ? 'कल है!' : 'Tomorrow!') : days === 0 ? (S.lang==='hi' ? 'आज है!' : 'Today!') : '';
  return el('section',{class:'festival fest-'+f.key, style:`--fbg:${f.bg};--facc:${f.accent}`, 'aria-label':w.eyebrow},
    f.key==='christmas' ? shootingStars([[-10, 62, 1.5, 10], [-20, 84, 5.2, 12], [-5, 104, 8.8, 11]]) : null,
    el('div',{class:'wrap fest-inner'},
      el('div',{class:'fest-text'},
        el('div',{class:'fest-eyebrow'}, w.eyebrow, when ? el('span',{class:'fest-when'}, when) : null),
        el('h2',null, w.title), el('p',null, w.sub)),
      el('div',{class:'fest-deco','aria-hidden':'true',html:`<svg viewBox="${f.deco==='ornaments'?'0 0 300 130':'0 0 480 80'}" preserveAspectRatio="${f.deco==='ornaments'?'xMidYMin meet':'xMidYMid meet'}"><defs><radialGradient id="fglow"><stop offset="0" stop-color="#ffcf5a" stop-opacity=".55"/><stop offset="1" stop-color="#ffcf5a" stop-opacity="0"/></radialGradient></defs>${festivalDeco(f.deco)}</svg>`}),
      el('div',{class:'fest-actions'},
        el('button',{type:'button',class:'btn fest-cta',onclick:go}, pick ? w.cta : (f.gift ? (S.lang==='hi'?'वाउचर देखें':'See gift vouchers') : t('ask_wa'))),
        el('button',{type:'button',class:'fest-close','aria-label':'Hide',onclick:()=>{ try { sessionStorage.setItem('rp-fest-hide', f.key); } catch {} render(); }},'×'))));
}

/* Cinematic touch (see the CSS above). Light enough for phones; skipped with Data Saver. */
function cinematic(){
  const c = navigator.connection || {};
  if (c.saveData) return;
  if (!document.querySelector('.cine-grain')) document.body.append(el('div',{class:'cine-grain','aria-hidden':'true'}));
  try { if (!sessionStorage.getItem('rp-cine')) { sessionStorage.setItem('rp-cine','1');   // widescreen opening, first visit of a session
    const bars = el('div',{class:'cine-bars','aria-hidden':'true'}); document.body.append(bars); setTimeout(() => bars.remove(), 2000); } } catch {}
  if (!('IntersectionObserver' in window)) return;
  const seen = new Set();   // headings already revealed stay visible when the page redraws
  const io = new IntersectionObserver(es => es.forEach(e => {
    const t = e.target;
    if (t.tagName === 'H2') { if (e.isIntersecting) { t.classList.add('cine-in'); seen.add(t.textContent); io.unobserve(t); } }
    else t.classList.toggle('cine-zoom', e.isIntersecting);   // slow zoom only while the picture is on screen
  }), {rootMargin:'0px 0px -8% 0px'});
  const scan = () => {
    document.querySelectorAll('.block-head h2:not(.cine-pre)').forEach(h => { h.classList.add('cine-pre'); if (seen.has(h.textContent)) h.classList.add('cine-in'); else io.observe(h); });
    document.querySelectorAll('.art-frame img:not([data-cine]), .g-item img:not([data-cine])').forEach(i => { i.dataset.cine = '1'; io.observe(i); });
  };
  scan(); new MutationObserver(() => { clearTimeout(cinematic.t); cinematic.t = setTimeout(scan, 120); }).observe(document.getElementById('app'), {childList:true, subtree:true});
}
/* 3D touch (CSS above). Tilt only with a mouse or trackpad; the hero depth follows the pointer. */
function depth3d(){
  if (!matchMedia('(prefers-reduced-motion: no-preference)').matches || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  let raf = 0;
  document.addEventListener('pointermove', e => {
    const t = e.target.closest && e.target.closest('.card, .ticket');
    if (t) { t.classList.add('tilt3d','tilting');
      const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      const max = t.classList.contains('ticket') ? 7 : 6;
      t.style.setProperty('--ry', ((x - .5) * 2 * max).toFixed(2) + 'deg'); t.style.setProperty('--rx', ((.5 - y) * 2 * max).toFixed(2) + 'deg');
      t.style.setProperty('--gx', (x * 100).toFixed(1) + '%'); t.style.setProperty('--gy', (y * 100).toFixed(1) + '%'); }
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0;
      const band = document.querySelector('.band'); if (!band) return;
      const r = band.getBoundingClientRect(); if (e.clientY > r.bottom) return;
      band.style.setProperty('--px', ((e.clientX / innerWidth) - .5).toFixed(3)); band.style.setProperty('--py', (((e.clientY - r.top) / r.height) - .5).toFixed(3)); });
  }, {passive:true});
  document.addEventListener('pointerout', e => { const t = e.target.closest && e.target.closest('.card, .ticket');
    if (t && !t.contains(e.relatedTarget)) t.classList.remove('tilting'); }, {passive:true});
}
/* Hero title: each letter of the studio name in a bright version of a workshop colour (Aipan geru, painting blue,
 * texture ochre, candle purple, handicraft teal, kids magenta), so it shows on every band.
 * enhance.js later splits the title into letters; the same colours follow from CSS (.hero h1 .split-char). */
/* A few shooting stars that streak across the hero now and then (each one every 9–16 s, staggered).
 * Pure CSS; hidden for people who ask for reduced motion. */
function shootingStars(stars){
  stars = stars || [[6, 62, 0.8, 11], [14, 88, 4.6, 13], [3, 40, 8.3, 16], [22, 74, 12.1, 9.5], [10, 52, 15.4, 14]];
  return el('div',{class:'shooting','aria-hidden':'true'}, stars.map(([top, left, delay, dur]) =>
    el('span',{style:`top:${top}%;left:${left}%;--d:${delay}s;--t:${dur}s`})));
}
function colourName(name){
  const words = String(name).split(' '); let k = 0;
  return words.flatMap((w, i) => {
    const out = [...w].map(ch => el('span',{class:'hc'+(k++ % 6)}, ch));
    return i < words.length - 1 ? [...out, ' '] : out;
  });
}
/* enhance.js rebuilds the hero title, tagline and intro letter by letter. While it does, they are empty for a
 * frame or two and everything below jumps up and back. Holding their drawn height stops that jump. */
function lockHeroText(){
  const els = [...document.querySelectorAll('.hero h1, .hero .sub, .hero p.lede')];
  els.forEach(e => { e.style.minHeight = ''; });
  els.forEach(e => { const h = e.offsetHeight; if (h) e.style.minHeight = h + 'px'; });
}
let lockT; window.addEventListener('resize', () => { clearTimeout(lockT); lockT = setTimeout(lockHeroText, 250); });

/* ======================================================= Google events */
let lastLD = '';
function updateStructuredData(){
  const st = S.settings, base = siteUrl();
  const addr = {'@type':'PostalAddress', streetAddress: st.address || 'Dehradun', addressLocality:'Dehradun', addressRegion:'Uttarakhand', postalCode: (String(st.address||'').match(/\b\d{6}\b/)||[''])[0] || undefined, addressCountry:'IN'};
  const place = {'@type':'Place', name:studioName(), address: addr};
  const pin = mapCoords(); if (pin) { const [lat, lng] = pin.split(',').map(Number); place.geo = {'@type':'GeoCoordinates', latitude: lat, longitude: lng}; }
  const performer = {'@type':'Person', name: st.artistName || 'Akanksha Singhal'};
  const validFrom = new Date(Date.now() - 864e5).toISOString().slice(0,10) + 'T00:00:00+05:30';
  const logo = new URL('logo-512.png', base).href;
  const events = upcoming().filter(w => w.status!=='cancelled').slice(0,20).map(w => {
    const [h,m] = w.start.split(':').map(Number), end = h*60+m+(w.durationMins||120);
    return {'@type':'Event', name:w.title, description:w.description || `${w.category} workshop at ${studioName()}`,
      startDate:`${w.date}T${w.start}:00+05:30`, endDate:`${w.date}T${String(Math.floor(end/60)).padStart(2,'0')}:${String(end%60).padStart(2,'0')}:00+05:30`,
      eventStatus:'https://schema.org/EventScheduled', eventAttendanceMode:'https://schema.org/OfflineEventAttendanceMode',
      location:place, image:[w.photo || logo], performer, organizer:{'@type':'Organization', name:studioName(), url:base},
      offers:{'@type':'Offer', price:String(w.price), priceCurrency:'INR', url:base+'#calendar', validFrom, availability: seatsLeft(w)>0 ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut'}};
  });
  // The studio itself (LocalBusiness) is described once, in index.html, so Google doesn't count it twice.
  const data = events.map(e => ({'@context':'https://schema.org', ...e}));
  data.push({'@context':'https://schema.org','@type':'FAQPage', mainEntity: [...faqItems(st), ...(S.makery || MAKERY_DEFAULT).length ? makeryFaqItems() : []].map(([q,a]) => ({'@type':'Question', name:q, acceptedAnswer:{'@type':'Answer', text:a}}))});
  const json = JSON.stringify(data);
  if (json === lastLD) return; lastLD = json;
  let tag = document.getElementById('ld-events');
  if (!tag) { tag = document.createElement('script'); tag.type = 'application/ld+json'; tag.id = 'ld-events'; document.head.append(tag); }
  tag.textContent = json;
}

/* ========================================================= data loading */
function apply(data){
  S.settings = data.settings || {};
  S.workshops = Array.isArray(data.workshops) ? data.workshops : [];
  S.gallery = Array.isArray(data.gallery) ? data.gallery : [];
  S.artworks = Array.isArray(data.artworks) ? data.artworks : [];
  S.reviews = Array.isArray(data.reviews) ? data.reviews : [];
  S.makery = Array.isArray(data.makery) ? data.makery : null;   // null: older script without the Makery tab
  S.updated = data.updated || null;
  S.loaded = true;
}
/* Google's script sometimes hangs: give up after 15 s and try once more. */
async function getData(){
  for (let attempt = 0; ; attempt++) {
    const ctl = 'AbortController' in window ? new AbortController() : null;
    const timer = ctl && setTimeout(() => ctl.abort(), 15000);
    try {
      const res = await fetch(API + (API.includes('?') ? '&' : '?') + 't=' + Date.now(), ctl ? {signal: ctl.signal} : {});
      return await res.json();
    } catch (err) { if (attempt >= 1) throw err; }
    finally { clearTimeout(timer); }
  }
}
/* What the page shows, minus the "built at" time, so an unchanged Sheet doesn't redraw the page. */
let shownData = '';
const dataKey = d => { try { const { updated, ...rest } = d || {}; return JSON.stringify(rest); } catch { return ''; } };
async function load(){
  if (!API) { apply(sampleData()); render(); return; }
  try {
    const data = await getData();
    if (!data.ok) throw new Error(data.error || 'bad');
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(data)); } catch {}
    const key = dataKey(data);
    if (key === shownData && S.loaded && !S.error) {   // same as on screen: just refresh the footer time
      S.updated = data.updated || S.updated;
      const u = document.querySelector('footer .updated');
      if (u && S.updated) u.textContent = 'Calendar updated ' + new Date(S.updated).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});
      return;
    }
    apply(data); S.error = false; shownData = key;
  } catch { S.error = true; S.loaded = true; }
  render();
}

/* Scroll animations (enhance.js / GSAP ScrollTrigger) work out their trigger points once. The page then grows and
 * shrinks (Sheet data, the round carousel, folded sections), which can leave a trigger below the end of the page,
 * e.g. "How booking works" never appearing. When the page height changes, fire a resize so they recalculate. */
(function(){
  if (!('ResizeObserver' in window)) return;
  let last = 0, t = 0;
  new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => {
    const h = document.documentElement.scrollHeight;
    if (Math.abs(h - last) > 40) { last = h; window.dispatchEvent(new Event('resize')); }
  }, 250); }).observe(document.body);
})();
/* Safety net for "How booking works": some phone browsers (e.g. desktop-site mode, zoomed out) never fire the
 * scroll animation, leaving the four steps invisible. Once the list is on screen, show anything still hidden. */
(function(){
  if (!('IntersectionObserver' in window)) return;
  const reveal = list => [list, ...list.children].forEach(n => {
    if (parseFloat(getComputedStyle(n).opacity) < 0.5 || getComputedStyle(n).visibility === 'hidden') {
      n.style.transition = 'opacity .5s ease, transform .5s ease';
      n.style.visibility = 'visible'; n.style.opacity = '1'; n.style.transform = 'none';
    }
  });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setTimeout(() => reveal(e.target), 1200); }));
  let tries = 0, seen = null;
  const find = setInterval(() => {
    const list = document.querySelector('.rb-steps h2 ~ p + div');
    if (list && list !== seen) { seen = list; io.observe(list); }
    if (++tries > 90) clearInterval(find);
  }, 1000);
})();
/* Back-to-top button: appears after scrolling down, sits just above the chat button. */
(function(){
  const b = document.createElement('button');
  b.type = 'button'; b.id = 'toTop'; b.className = 'to-top';
  b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  const label = () => { const l = S.lang==='hi' ? 'ऊपर जाएँ' : 'Back to top'; b.setAttribute('aria-label', l); b.title = l; };
  b.addEventListener('click', () => { label(); window.scrollTo({ top: 0, behavior: REDUCE_MOTION.matches ? 'auto' : 'smooth' }); });
  document.body.appendChild(b); label();
  let t = 0; const check = () => { t = 0; const on = window.scrollY > window.innerHeight * 1.2; if (on) label(); b.classList.toggle('show', on); };
  window.addEventListener('scroll', () => { if (!t) t = requestAnimationFrame(check); }, { passive: true });
  check();
  const st = document.createElement('style'); st.textContent = `
.to-top{position:fixed;z-index:41;right:max(22px,calc(env(safe-area-inset-right,0px) + 22px));bottom:calc(84px + env(safe-area-inset-bottom,0px));width:44px;height:44px;border-radius:50%;border:1px solid var(--line);background:var(--surface);color:var(--geru);display:grid;place-items:center;cursor:pointer;box-shadow:0 6px 18px rgba(60,20,0,.18);opacity:0;visibility:hidden;transform:translateY(12px);transition:opacity .25s,transform .25s,visibility 0s .25s}
.to-top.show{opacity:1;visibility:visible;transform:none;transition:opacity .25s,transform .25s,visibility 0s}
.to-top:hover{background:var(--geru);color:#fff;border-color:var(--geru)}
@media (max-width:600px){.to-top{right:max(22px,calc(env(safe-area-inset-right,0px) + 22px));bottom:calc(86px + env(safe-area-inset-bottom,0px))}}
@media (prefers-reduced-motion:reduce){.to-top{transition:none}}`;
  document.head.append(st);
})();
/* The logo and name at the top always go back to the home view: all workshops, top of the page. */
document.querySelector('.topbar > a')?.addEventListener('click', e => { e.preventDefault();
  if (S.cat !== 'All') { S.cat = 'All'; render(); }
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  window.scrollTo({ top: 0, behavior: 'smooth' }); });
document.getElementById('langBtn')?.addEventListener('click', () => { S.lang = S.lang==='hi' ? 'en' : 'hi'; try { localStorage.setItem('rp-lang', S.lang); } catch {} render(); });
try { const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); if (API && cached && cached.ok) { apply(cached); shownData = dataKey(cached); } } catch {}
render();
load();
ping('visit');
cinematic();
depth3d();
try { const q = new URLSearchParams(location.search), gc = q.get('giftcard'); if (gc) setTimeout(() => openGiftCard(gc.toUpperCase(), q.get('p') || ''), 600); } catch {}
setTimeout(() => consentBanner(false), 1500);
setInterval(() => { if (!document.hidden && API && !document.getElementById('modalRoot').children.length) load(); }, 120000);
})();
