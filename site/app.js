import * as C from './config.js';
import { ZONES, GENDERS, MEET, MEET_LABEL, INTENT, STEPS, FIELDS, label, REASONS, asks } from './options.js';
import { svg, field, openPick, selfie } from './ui.js';
import { source, count, link } from './track.js';
let desk; // the admin screens load only when an admin opens them
window.afterhoursStarted = true;

const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const store = { get(k) { try { return JSON.parse(localStorage.getItem('ah-' + k)); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem('ah-' + k) : localStorage.setItem('ah-' + k, JSON.stringify(v)); } catch {} } };
const joined = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' aur ' + a.at(-1);
const real = C.BACKEND_URL && C.BACKEND_KEY;
const contact = C.CONTACT_EMAIL ? `<a href="mailto:${esc(C.CONTACT_EMAIL)}">${esc(C.CONTACT_EMAIL)}</a>` : '<a href="https://www.instagram.com/raahiclub/" target="_blank" rel="noopener">@raahiclub on Instagram</a>';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const src = source();
let api, me = null, match = null, line = null, msgs = [], answers = null, picks = null, editing = null, fresh = false, writing = false, askAt = 0, poll, shown, reporting = null, draft = store.get('draft') || {};

const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 4500); };
const till = iso => new Date(iso).toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'Asia/Kolkata' }) + ', raat 8 baje';
const calendar = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=Open+afterhours&details=Aaj+raat+ka+insaan+aa+gaya.&dates=20270101T200000/20270101T201500&ctz=Asia/Kolkata&recur=RRULE:FREQ%3DDAILY';

/* ---------- pieces ---------- */
const D8 = () => { const d = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }); return `'${d.slice(2).replace(/-/g, ' ')}`; };
const stamp = t => `<span class="stamp" aria-hidden="true">${t}</span>`;
// A print: photo, date stamp, and sometimes a handwritten caption
const print = (inner, { c = '', st = '', cap = '' } = {}) => `<figure class="print ${c}"><div>${inner}${st ? stamp(st) : ''}</div>${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`;
const photo = (n, w, h, alt = '', lazy = 1) => `<img src="img/${n}.webp" width="${w}" height="${h}" alt="${alt}" ${lazy ? 'loading="lazy" decoding="async"' : 'fetchpriority="high"'} draggable="false">`;
const blank = (t, cap) => print(`<div class="empty" style="height:100%">${stamp(t)}</div>`, { c: 'pola solo drop', cap });
const bot = (t, c = '') => `<div class="bub ${c}">${t}</div>`, you = (t, c = '') => `<div class="bub you ${c}">${t}</div>`;
const dots = '<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>';
const JUMPS = [['start', 'Landing page'], ['google', 'Sign in with Google'], ['insta', 'Opened inside Instagram'], ['join', 'Join form'], ['waitlist', 'On the waitlist'], ['questions', 'Profile questions'], ['selfie', 'Live selfie'], ['match', 'Tonight’s person'], ['chat', 'First chat'], ['week', 'Chat after a week'], ['admin', 'Your admin page']];
const previewBar = () => api.demo ? `<div class="preview">${field({ id: 'jump', name: 'jump', label: 'Sample preview', o: JUMPS, ph: 'Jump to a screen', tone: 'small' })}</div>` : '';
const top = r => { if (r === 'profile' || r === 'home' && match) return previewBar();
  return `${previewBar()}<div class="top"><a class="logo" href="#${me?.joined ? 'home' : 'start'}">afterhours</a><nav>${me?.is_admin && !api.demo ? '<a href="#admin">Admin</a>' : ''}${me?.joined ? `<a class="round" href="#account" aria-label="Your account">${svg('user')}</a>` : me || ['signin', 'join'].includes(r) ? '' : '<a href="#signin">Sign in</a>'}</nav></div>`; };
const foot = `<footer class="mini"><a href="https://raahiclub.in/" target="_blank" rel="noopener">Raahi</a><a href="#rules">House rules</a><a href="#privacy">Privacy</a><span>18+, Delhi NCR</span></footer>`;
const radios = (name, label, o, v) => `<fieldset><legend>${label}</legend><div class="pills">${o.map(([k, t]) => `<label><input type="radio" name="${name}" value="${k}" required ${v === k ? 'checked' : ''}>${t}</label>`).join('')}</div></fieldset>`;
// Google refuses to sign people in inside Instagram's and Facebook's own browsers, so those people get a button to a real one.
const ua = navigator.userAgent; let insta = /Instagram|FBAN|FBAV|FB_IAB|Snapchat|; wv\)/.test(ua);
const outside = to => { const u = link(src.source, src.medium, src.campaign) + '&to=' + to.slice(1); return /Android/.test(ua) ? `intent://${u.replace(/^https?:\/\//, '')}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(u)};end` : u.replace(/^https:/, 'x-safari-https:'); };
const side = () => `<div class="pics2">${print(photo('garden', 736, 736, '', 0), { c: 'a drop' })}${print(photo('hill', 736, 920, '', 0), { c: 'b drop d2', st: '8:00' })}</div>`;
const gate = (head, text, to) => `<div class="enter">${side()}<div class="in"><h1>${head}</h1><div>${insta
  ? `<p>Instagram ke andar Google sign in nahi chalta. Ek tap mein ${/Android/.test(ua) ? 'Chrome' : 'Safari'} mein kholo, wahin se aage badhenge.</p><a class="btn wide" href="${esc(outside(to))}">${/Android/.test(ua) ? 'Chrome' : 'Safari'} mein kholo</a><button class="btn line wide" data-act="copyout">Link copy karo</button><p class="small">Button na chale toh upar ke menu se “Open in browser” chuno.</p>`
  : `<p>${text}</p><button class="gbtn" data-act="google" data-to="${to}">${svg('google', 20)}Sign in with Google</button><p class="err" role="alert">${sorry}</p><p class="small">Hum Google se sirf tumhara naam aur email lete hain. Email match ko kabhi nahi dikhta.</p>`}</div></div></div>`;
let sorry = '';
// The waitlist as a strip of film: each step fills one frame
const roll = at => `<ol class="roll" aria-label="Tum kahan ho">${[['Waitlist', '<img src="img/spin.webp" alt="" width="80" height="92">'], ['Profile', '<img src="img/garden.webp" alt="" width="80" height="92">'], ['Selfie check', '<img src="img/walk.webp" alt="" width="80" height="92">'], ['Raat 8 baje', stamp('8:00')]].map(([t, im], i) => `<li class="${i <= at ? 'on' : ''}" ${i === at ? 'aria-current="step"' : ''}><i>${i < at || i === 3 ? im : i === at ? svg(['check', 'user', 'cam', 'check'][i], 24) : ''}</i>${t}</li>`).join('')}</ol>`;
const mineNow = () => ({ ...me.answers, ...(store.get('answers') || {}) });
const looking = { friends: 'sirf dosti', dating: 'dosti pehle, dating ke liye open' };
const PHASE = { new_city: 'Dono sheher mein naye ho.', far: 'Dono ke dost door ho gaye.', new_job: 'Dono ki nayi job hai.', change: 'Dono ki life mein bahut kuch badla hai.', people: 'Dono ko bas naye log chahiye.' };
const why = m => { const s = m.shared, w = []; if (PHASE[s.phase]) w.push(PHASE[s.phase]); if (s.places.length) w.push(`Dono ko ${joined(s.places.slice(0, 2))} pasand hai.`); if (s.music.length) w.push(`Dono ${joined(s.music.slice(0, 2))} sunte hain.`); if (!w.length && s.topics.length) w.push(`Dono ${joined(s.topics.slice(0, 2))} pe ghanton bol sakte hain.`); return w.length ? w.slice(0, 2).join(' ') : 'Alag log, same sawaal. Maza wahin aata hai.'; };
const about = m => `${m.about ? `<p>“${esc(m.about)}”</p>` : ''}${m.song ? `<p><b>Repeat pe:</b> ${esc(m.song)}</p>` : ''}`;
const leave = m => `<div class="row wide-gap"><button class="link" data-act="end">Chat khatam karo</button><button class="link" data-act="report" data-id="${m.id}">Report ${esc(m.name)}</button></div>`;

/* ---------- landing ---------- */
const TASTE = [['Office se 6 baje nikal gaya.', '6 baje? Suraj asli mein hota hai kya?'], ['Chai wale ko naam yaad tha.', 'Yeh toh promotion se badi cheez hai.'], ['Bas neend acchi aayi.', 'Bas? Yeh toh poore Delhi ka sapna hai.']];
const S = {
  start: () => `<section class="hero"><div class="pile" id="pile">${print(photo('spin', 736, 979, 'Do log jungle mein naach rahe hain', 0), { c: 'a drop', st: D8() })}${print(photo('garden', 736, 736, 'Do log garden mein', 0), { c: 'b drop d2' })}${print(photo('walk', 736, 1102), { c: 'd drop d4', st: D8() })}${print(photo('lake', 736, 736, 'Do log jheel ke kinare naach rahe hain', 0), { c: 'c drop d3', st: D8() })}<p class="hand">isi ka wait tha</p></div>
<div><h1>Raat 8 baje, ek naya insaan.</h1><p>Swipe nahi. Bheed nahi. Dono ek sawaal ka jawab do, phir baat shuru.</p><a class="btn wide" href="#join">Waitlist join karo</a></div></section>

<section class="fog"><div class="sec try"><div class="rise"><h2>Jawab do, photo develop hogi.</h2><p class="lead">Pehle chehra nahi, pehle baat. Dono same sawaal ka jawab dete ho, tab photo saaf hoti hai. Yeh sample hai, khud karke dekho.</p></div>
<div class="taste rise" id="taste">${print(`<img src="img/sample-soft.webp" width="200" height="241" alt=""><img src="img/sample-clear.webp" width="640" height="772" alt="Sample photo, tumhare jawab ke baad saaf" loading="lazy">`, { c: 'pola', st: '8:00', cap: 'Meher, 24' })}<div aria-live="polite"><p class="q2">is hafte ki sabse chhoti si acchi cheez?</p><div class="opts" style="margin-top:16px">${TASTE.map((t, i) => `<button data-act="taste" data-i="${i}">${t[0]}</button>`).join('')}</div></div></div></div></section>

<section class="sec day">${print(photo('walk', 736, 1102, 'Do log haath pakad ke bahar ja rahe hain'), { c: 'rise', st: D8() })}<div><h2 class="rise">Raat 8 se agli raat 8.</h2><ol>
<li class="rise"><span class="stamp">8:00</span><h3>Ek insaan aata hai</h3><p>Tumhari jagah, music aur baaton se chuna hua. Swipe karne ko kuch hai hi nahi.</p></li>
<li class="rise"><span class="stamp">8:12</span><h3>Dono jawab dete ho</h3><p>Same sawaal, apne shabdon mein. Photo develop hoti hai, chat khulti hai.</p></li>
<li class="rise"><span class="stamp">8:00</span><h3>Agli raat, dono chunte ho</h3><p>Dono ne “chalne do” bola toh chat rehti hai, aur naya koi nahi aata. Phir chai pe jao.</p></li></ol></div></section>

<section class="fog"><div class="sec"><div class="dm">
<h3 class="bub you rise">Toh yeh dating app hai?</h3>${bot('Thoda alag. Tum batao sirf dosti chahiye ya dating ke liye bhi open ho. Milenge wahi jo same chahte hain.', 'rise')}
<h3 class="bub you rise">Log asli hain na?</h3>${bot('Team ka ek insaan har live selfie ko profile photo se milata hai. Match nahi, toh entry nahi.', 'rise')}
<h3 class="bub you rise">Aur agar bolne ko kuch na ho?</h3><div class="bub rise"><p>“Kuch sujhao” dabao, sawaal mil jaayega:</p><ul><li>Rank karo: jhol, steamed, fried</li><li>Metro mein kya sunte ho?</li><li>MKT pehli baar kiske saath gaye the?</li></ul></div></div></div></section>

<section class="sec"><div class="pinkn rise"><div><h2>“Hii dear” wale bahar.</h2><ul><li>Jawab ke bina koi message nahi<span>Jab tak tum jawab na do, koi tumhe likh nahi sakta.</span></li><li>Ek tap mein chat khatam<span>Aur woh insaan dobara kabhi nahi dikhega.</span></li><li>Pehli baar, public jagah<span>Hum chehra check karte hain, police record nahi. Milne jao toh ek dost ko bata dena.</span></li></ul></div></div></section>

<footer class="end"><div class="endpic">${photo('spin', 736, 979, 'Do log naach rahe hain')}<div><p class="last">ghar pahunch ke message karna</p><a class="btn light" href="#join">Waitlist join karo</a></div></div>
<div class="endrow"><div><p>afterhours, <a href="https://raahiclub.in/" target="_blank" rel="noopener">Raahi</a> ki taraf se.</p><nav aria-label="Instagram"><a href="https://www.instagram.com/raahiclub/" target="_blank" rel="noopener">${svg('ig', 20)}raahiclub</a><a href="https://www.instagram.com/framesbyrajj/" target="_blank" rel="noopener">${svg('ig', 20)}framesbyrajj, banane wala</a></nav><nav aria-label="Footer"><a href="#rules">House rules</a><a href="#privacy">Privacy</a><a href="#signin">Sign in</a></nav></div>
<div><p>Aaj kuch zyada hi bhaari lag raha hai? Tele-MANAS par baat karo. Free hai, din ho ya raat.</p><nav aria-label="Helplines"><a href="tel:14416">Tele-MANAS: 14416</a><a href="tel:112">Khatra ho toh: 112</a><a href="tel:181">Women’s helpline: 181</a></nav></div></div><p class="mega" aria-hidden="true">afterhours</p></footer>`,

/* ---------- getting in ---------- */
  join: () => { if (!me) return gate('Pehle bas ek tap.', 'Google se sign in karo, phir do minute mein apna profile banao. Isse sabka email asli rehta hai, aur bots bahar.', '#join'); const d = draft;
    return `<div class="enter">${side()}<div class="in"><h1>Hi, tum kaun?</h1><form data-form="join" novalidate>
<fieldset class="part"><legend class="sr">Tum</legend><label class="field"><span>First name</span><input type="text" id="j-name" name="name" autocomplete="given-name" maxlength="40" value="${esc(d.name)}"></label>
${field({ id: 'j-dob', name: 'dob', label: 'Date of birth', kind: 'date', value: d.dob || '', ph: 'Din, mahina, saal' })}${radios('gender', 'Main hoon', Object.entries(GENDERS), d.gender)}
${field({ id: 'j-zone', name: 'zone', label: 'Kahan rehte ho', o: ZONES.map(z => [z, z]), value: d.zone || '', ph: 'Area chuno' })}</fieldset>
<fieldset class="part"><legend class="sr">Kisse milna hai</legend>${radios('meet', 'Milna hai', Object.entries(MEET_LABEL), d.meet)}${radios('intention', 'Chahiye', Object.entries(INTENT), d.intention)}</fieldset>
<fieldset class="part"><legend class="sr">Agree karo</legend><label class="check"><input type="checkbox" id="j-ok" name="ok"><span>I’m 18 or older, and I agree to the <a href="#rules">house rules</a> and <a href="#privacy">privacy note</a>.</span></label></fieldset>
<p class="err" role="alert"></p><button class="btn wide">Waitlist join karo</button></form></div></div>`; },
  signin: () => gate('Wapas aa gaye? Accha laga.', 'Usi Google account se aao jisse join kiya tha.', '#home'),

  home() {
    const n = esc(me.name), remind = `<a class="link" href="${calendar}" target="_blank" rel="noopener">Google Calendar mein 8 baje ka reminder</a>`;
    if (me.status === 'banned') return `<div class="head"><h1>Your account is closed</h1></div><div class="sheet"><p>You broke the house rules, so you can’t use afterhours. If you think that’s a mistake, write to ${contact}.</p></div>`;
    if (match) return S.tonight();
    const ended = me.ended ? `<div class="sheet"><p>${esc(me.ended.name)} ke saath chat khatam ho gayi. Dobara match nahi hoga.</p><button class="link" data-act="report" data-id="${me.ended.id}">Report ${esc(me.ended.name)}</button></div>` : '';
    const got = mineNow(), filled = STEPS.filter(x => x.o || x.parts ? (x.parts || [x]).every(f => got[f.k]?.length) : false).length, ask = !got.phase || !got.want ? `<div class="note-p" style="--r:-1deg"><p>Do naye sawaal hain. Batao, toh match aur sahi milega.</p><a class="link" href="#profile">10 second lagenge</a></div>` : '';
    if (me.status === 'waitlist') return `<div class="head"><h1>${me.live ? `Bas thoda aur, ${n}` : `List mein ho, ${n}`}</h1></div>${roll(1)}${me.note ? `<div class="sheet"><p class="err">${esc(me.note)}</p></div>` : ''}
<p>${me.live ? 'Profile poori karo, hum check karte hain, phir kisi se milte hain.' : 'Pehle ek chhota group shuru kar rahe hain, taaki milne ke liye log hon. Shuru hote hi email karenge. Tab tak, apne baare mein batao?'}</p>
<a class="btn wide" href="#profile">${filled ? `Baat aage badhao (${filled} ho gaye)` : 'Chalo, baat karte hain'}</a><p class="tiny">Do minute. Form nahi, bas baat.</p><button class="link mid" data-act="invite">Kisi acche dost ko link bhejo</button>`;
    if (me.status === 'review') return `<div class="head"><h1>Photo check ho rahi hai</h1></div>${roll(2)}<p>Team ka ek asli insaan har selfie dekhta hai. Ek din lag sakta hai. Tumhe kuch nahi karna.</p>`;
    if (!me.live) return `<div class="head"><h1>Sab set hai, ${n}</h1></div>${roll(3)}<p>Profile approved. afterhours khulte hi email aayega.</p>${ask}${remind}`;
    return me.paused ? `${blank('--:--', 'break pe')}<h1>Araam karo, ${n}</h1><p>Koi naya nahi aayega jab tak tum na bolo.</p><button class="btn wide" data-act="pause">Wapas shuru karo</button>${ended}`
      : `${blank('8:00', 'aaj raat?')}<h1>Raat 8 baje milte hain</h1><p>Roz raat hum sabke liye sabse accha match dhoondhte hain. Aaj koi nahi mila? Toh kal tumhara number upar hoga.</p><p class="note">Teen din mein ek baar khol lena, taaki pata rahe tum yahin ho.</p>${ask}${remind}${ended}`;
  },

/* ---------- tonight ---------- */
  tonight() {
    const m = match, n = esc(m.name);
    if (m.their_answer != null) return S.chat();
    if (writing) return `<form class="ask" data-form="answer"><button type="button" class="round" data-act="unwrite" aria-label="Back">${svg('back')}</button><h1><label for="a-body">${esc(m.question)}</label></h1><textarea id="a-body" name="body" maxlength="600" required placeholder="Jaise bolte ho, waise likho"></textarea><p class="note">${n} ke paas bhi yahi sawaal hai. Dono likhoge, tab jawab aur photo dikhegi.</p><p class="err" role="alert"></p><button class="btn wide">Jawab bhejo</button></form>`;
    return `<section class="eve"><div class="till"><p>Aaj raat</p><a class="round" href="#account" aria-label="Your account">${svg('user')}</a></div>
<div class="set">${print(`<img id="face" class="blur" alt="Photo of ${n}, blurred until you both answer">`, { c: 'pola drop', st: '8:00', cap: `${n}, ${m.age}` })}<p class="note-p pop p3">${esc(why(m))}</p></div>
${m.my_answer ? `<div class="msgs"><div class="bub you pop">${esc(m.my_answer)}</div><div class="bub pop p3">${dots}<span>${n} ke jawab ka wait hai</span></div></div>` : `<h1>${esc(m.question)}</h1><button class="btn wide" data-act="write">Jawab do, photo saaf hogi</button>`}
<details><summary>${n} ke baare mein aur</summary><div><p>${esc(m.zone)}. ${esc(looking[m.intention][0].toUpperCase() + looking[m.intention].slice(1))}.</p>${about(m)}<p>${till(m.expires_at)} tak ka time hai.</p>${leave(m)}</div></details></section>`;
  },

  chat() {
    const m = match, n = esc(m.name), going = m.state === 'going', week = going && Date.now() - new Date(m.starts_at) > 6 * 864e5;
    return `<section class="chat"><header>${print(`<img id="face" alt="Photo of ${n}">`)}<div><h1>${n}, ${m.age}</h1><p id="status">${going ? 'Dono ne chalne diya' : till(m.expires_at) + ' tak'}</p></div><a class="round" href="#account" aria-label="Your account">${svg('user')}</a></header>
<details class="more"><summary>${n} ke baare mein</summary><div><p>${esc(m.zone)}. ${esc(looking[m.intention][0].toUpperCase() + looking[m.intention].slice(1))}.</p><p>${esc(why(m))}</p>${about(m)}${going ? '' : `<p>We never tell ${n} what you choose.</p>`}${leave(m)}</div></details>
<div class="msgs" id="msgs" role="log" aria-label="Chat with ${n}">${print('<img data-face alt="" width="260" height="290">', { c: 'pola first dev' })}<p class="q">${esc(m.question)}</p>${bot(esc(m.their_answer))}${you(esc(m.my_answer))}</div><div id="typing" class="bub" hidden>${dots}</div>
<div class="dock">${week ? `<p class="note">Ek hafta ho gaya. Milna hai? Public jagah, apne aap aana jaana, aur ek dost ko bata dena.</p>` : ''}<form class="send" data-form="send"><textarea id="m-body" name="body" rows="1" maxlength="1000" required aria-label="Message to ${n}" placeholder="${n} ko likho"></textarea><button class="btn" aria-label="Send">${svg('send')}</button></form>
<div class="quick">${week ? '<button data-act="suggest">Plan suggest karo</button>' : '<button data-act="hint">Kuch sujhao</button>'}${going ? '' : `<button data-act="keep" aria-pressed="${m.my_choice === 'keep'}">Chalne do</button><button data-act="move" aria-pressed="${m.my_choice === 'move'}">Yahin tak</button>`}</div>${going ? '' : '<p class="tiny">Dono “chalne do” chunoge, tabhi chat rahegi.</p>'}</div></section>`;
  },

/* ---------- profile, as a chat ---------- */
  profile() {
    if (!me.joined) return S.home();
    const L = steps(), at = here(), s = L[at], out = [bot(me.status === 'waitlist' ? `Hi ${esc(me.name)}! Form nahi bharna, bas baat karni hai.` : 'Kuch badalna hai? Apne jawab par tap karo.')];
    const old = []; const fold = editing == null && me.status === 'waitlist' ? at - 2 : 0; // earlier answers fold away, so the next question is always in view
    L.forEach((x, i) => { if (i >= at && editing == null || !done(x) || i === at) return; const last = fresh && i === at - 1;
      (i < fold ? old : out).push(bot(x.q), `<button class="bub you ${last ? 'pop' : ''}" data-act="edit" data-i="${i}" aria-label="Change: ${esc(x.q)}">${said(x)}</button>`, bot(esc(x.r(x.parts ? answers : answers[x.k])), last ? 'pop p3' : '')); });
    if (old.length) out.splice(0, 1, `<details class="past"><summary>Pehle ke ${fold} jawab dekho</summary><div>${old.join('')}</div></details>`);
    out.push(`<h1 class="ask-now ${fresh ? 'pop p4' : ''}">${s ? s.q : me.status === 'waitlist' ? 'Bas itna hi. Bhej dein?' : 'Sab theek lag raha hai?'}</h1>`);
    const n = L.filter(done).length;
    return `<section class="talkform"><header><a class="round" href="#${me.status === 'waitlist' ? 'home' : 'account'}" aria-label="Back">${svg('back')}</a><div class="steps" role="progressbar" aria-label="Profile progress" aria-valuenow="${n}" aria-valuemin="0" aria-valuemax="${L.length}"><i style="transform:scaleX(${n / L.length})"></i></div><b>${n} / ${L.length}</b></header>
<div class="msgs" id="log" role="log">${out.join('')}</div><form class="dock ${fresh ? 'pop p4' : ''}" data-form="${s ? 'step' : 'finish'}">${s ? S.input(s) : S.ages()}<p class="err" role="alert"></p>${s?.o && !s.many ? '' : `<button class="btn wide" id="go">${s ? s.optional ? 'Bhejo, ya skip' : 'Bhejo' : me.status === 'waitlist' ? 'Haan, bhej do' : 'Save karo'}</button>`}</form></section>`;
  },
  ages() { const lo = answers.age_min, hi = Math.min(answers.age_max, 60);
    return `<div class="range" style="--a:${lo};--b:${hi}"><p class="lab">Kis umar ke log?</p><output id="ageout">${lo} se ${hi} saal</output><div class="track"><input type="range" id="p-min" name="min" min="18" max="60" value="${lo}" aria-label="Sabse kam umar"><input type="range" id="p-max" name="max" min="18" max="60" value="${hi}" aria-label="Sabse zyada umar"></div><p class="note" id="agehint" aria-live="polite">${ageHint(lo, hi)}</p></div>`; },
  input(s) {
    if (s.o || s.parts) { const L = s.parts || [s]; picks = Object.fromEntries(L.map(f => [f.k, new Set([answers[f.k] ?? (f.k === 'zones' ? me.zone : f.k === 'languages' ? ['Hindi', 'English'] : [])].flat())]));
      const pills = f => `<div class="pills" role="group" aria-label="${esc(f.q)}">${(Array.isArray(f.o) ? f.o.map(x => [x, x]) : Object.entries(f.o)).map(([v, t]) => `<button type="button" data-act="pick" data-f="${f.k}" data-v="${esc(v)}" aria-pressed="${picks[f.k].has(v)}">${esc(t)}</button>`).join('')}</div>`;
      return s.parts ? `<div class="parts">${L.map(f => f.k === 'languages' ? `<details><summary>${esc(f.q)}: ${esc([...picks[f.k]].join(', '))}. Badlo?</summary>${pills(f)}</details>` : `<div class="${f.k}"><p class="lab">${esc(f.q)}</p>${pills(f)}</div>`).join('')}</div>` : `${s.many < 4 ? `<p class="note" id="most">${s.many} tak chuno</p>` : ''}${pills(s)}`; }
    if (s.text) return s.long ? `<textarea id="p-text" name="text" maxlength="${s.text}" placeholder="${esc(s.ph)}" aria-label="${esc(s.q)}">${esc(answers[s.k])}</textarea>` : `<input type="text" id="p-text" name="text" maxlength="${s.text}" placeholder="${esc(s.ph)}" aria-label="${esc(s.q)}" value="${esc(answers[s.k])}">`;
    if (s.k === 'selfie') return `<p class="note">Camera khulega, aur hum batayenge kitni ungliyan dikhani hain. Gallery se nahi chalegi.</p><button type="button" class="pic live" data-act="selfie"><span id="pv-selfie">${svg('cam', 30)}Camera kholo</span></button>`;
    return `<label class="pic"><span id="pv-photo">${svg('photo', 30)}Gallery se chuno</span><input type="file" id="f-photo" data-file="photo" accept="image/*"></label>`;
  },

  account() {
    const a = mineNow(), bit = (t, k) => a[k]?.length ? `<div><dt>${t}</dt><dd>${[].concat(a[k]).map(x => `<span>${esc(label(k, x))}</span>`).join('')}</dd></div>` : '';
    const bits = bit('Abhi', 'phase') + bit('Aisa insaan', 'want') + bit('Mann halka karne', 'places') + bit('Playlist', 'music') + bit('Repeat pe', 'song') + bit('Ghanton baat', 'topics') + bit('Accha Sunday', 'sunday') + bit('Free shaam', 'evenings') + bit('Plan', 'pace'), has = me.status !== 'waitlist' || a.photo;
    return `<section class="mine">${print(`<div class="none" aria-hidden="true">${esc(me.name[0].toLowerCase())}</div><img hidden ${has ? `data-path="${me.id}/photo.jpg"` : ''} alt="Tumhari photo" style="position:absolute;inset:0">`, { c: 'pola drop', cap: `${esc(me.name)}, ${me.age}` })}<p class="note-p pop p3">${a.about ? `“${esc(a.about)}”` : 'Tumhara dost tumhare baare mein kya bolega?'}</p></section>
<h1 class="sr">Your profile</h1><p>${esc(me.zone)}. ${esc(looking[me.intention][0].toUpperCase() + looking[me.intention].slice(1))}. ${me.status === 'waitlist' ? 'Profile abhi adhoori hai. Jitna bataoge, match utna sahi milega.' : 'Match ko photo pehle dhundhli dikhti hai.'}</p>
${me.status === 'review' ? '' : `<a class="btn wide" href="#profile">${me.status === 'waitlist' ? 'Profile poori karo' : 'Apne jawab badlo'}</a>`}
${bits ? `<dl class="bits">${bits}</dl>` : ''}
<div class="menu">${me.status === 'approved' ? `<button data-act="pause"><span>${me.paused ? 'Wapas shuru karo' : 'Break lo'}<small>${me.paused ? 'Abhi pause hai. Koi naya nahi aayega.' : 'Koi naya nahi aayega. Khuli chat chalti rahegi.'}</small></span></button>` : ''}
<a href="#rules">House rules${svg('down', 18)}</a><a href="#privacy">Privacy${svg('down', 18)}</a><button data-act="signout">Sign out</button><button data-act="delete">Delete my account</button></div>
<p class="note">To change your name, photo, or who you’d like to meet, write to ${contact}.</p>`;
  },

  rules: () => `<div class="head"><h1>House rules</h1></div><article class="article"><ul class="facts"><li>Be 18 or older, and be yourself. Fake photos or details mean you’re out.</li><li>Say honestly if you’re here for friends or open to dating.</li><li>No abuse, no sexual messages, no pressure. A no is a no, and so is silence.</li><li>Never ask anyone for money, and never send any.</li><li>Don’t share anyone’s chats or photos.</li></ul>
<h2>When you meet</h2><ul class="facts"><li>Meet in a public place, and get there and home on your own.</li><li>Tell a friend who you’re meeting, where, and when you’ll be back.</li><li>Leave whenever you want. You don’t owe anyone a reason.</li></ul><p>We compare photos with selfies. We don’t check criminal records or ID, so please stay careful.</p><p><b>In danger? Call 112.</b> The women’s helpline is 181.</p><p>Report someone from the chat, or write to ${contact}.</p></article>${foot}`,

  privacy: () => `<div class="head"><h1>Privacy</h1></div><article class="article"><p>What we keep, and who can see it.</p><ul class="facts"><li><b>Your match sees</b> your first name, age, area, what you’re here for, your own words, your song, the answers you share, and a tiny, heavily blurred copy of your photo. After you’ve both answered the first question, they see your photo clearly.</li><li><b>Your match never sees</b> your email, date of birth, selfie, or whether you chose “yahin tak”.</li><li><b>Our team sees</b> your profile, photo and email. The selfie is taken live with your camera, and we delete it after checking it.</li><li><b>Chats</b> are stored so they work, and are not end-to-end encrypted. We read one only if it’s reported. A reported chat is copied and kept so we can act on it, even if an account is deleted.</li><li><b>Visits:</b> we count how many people open the site and which link or app they came from, and we save that link with your profile if you join. We don’t use outside trackers.</li><li><b>Google sign-in:</b> Google gives us your name and email, nothing else.</li><li><b>On your phone:</b> your browser keeps the photos you’ve opened so they load faster. They’re cleared when a match ends or you sign out.</li><li>We don’t sell your data or show ads.</li></ul><p>You can delete your account from the Account page. That removes your profile, photos and chats. Your sign-in name and email stay until you ask us to remove them. For that, or for a copy or a correction, write to ${contact}.</p><p>Your data is stored with Amazon Web Services (AWS), our hosting and database provider.</p></article>${foot}`,

  report: () => `<div class="head"><h1>Report this person</h1></div><form class="sheet" data-form="report"><p>The chat ends now. They won’t be told who reported them, and they meet nobody new until we’ve looked. We’ll be able to read this chat.</p><fieldset><legend>What happened?</legend><div class="pills">${REASONS.map(r => `<button type="button" data-act="reason" data-v="${r}" aria-pressed="false">${r}</button>`).join('')}</div></fieldset><label class="field"><span class="lab">Anything else we should know? (optional)</span><textarea id="r-details" name="details" maxlength="1000"></textarea></label><p>If you’re in danger right now, call 112.</p><p class="err" role="alert"></p><div class="row"><button class="btn">Send report</button><a class="link" href="#home">Cancel</a></div></form>`,

  admin: () => '<p class="note">Loading</p>',
};
/* ---------- admin (screens are in admin.js) ---------- */
const A = { tab: 'overview', f: 'all', q: '' };
async function admin(load = true) {
  desk ||= await import('./admin.js');
  if (load || !admin.h) admin.h = await api.call('admin_home');
  if (shown !== 'admin') return;
  $('#body').innerHTML = desk.page(admin.h, A, api.demo); thumbs();
}

/* ---------- the profile chat's memory ---------- */
const ageHint = (a, b) => b - a < 6 ? 'Range chhoti hai. Abhi log kam hain, toh thoda badhaoge toh koi milna aasaan hoga.' : 'Jitni khuli range, utne zyada log.';
const steps = () => me.status === 'waitlist' ? STEPS : STEPS.filter(s => s.k !== 'photo' && s.k !== 'selfie');
const done = s => s.parts ? s.parts.every(done) : s.many ? !!answers[s.k]?.length : s.text ? answers[s.k] != null : !!answers[s.k];
const here = () => { const L = steps(); if (editing != null) return editing; const i = L.findIndex(s => !done(s)); return i < 0 ? L.length : i; };
const words = f => [answers[f.k]].flat().map(v => label(f.k, v)).join(', ');
const said = s => { if (s.k === 'photo' || s.k === 'selfie') return `<img class="thumb" data-path="${me.id}/${s.k}.jpg" alt="Your ${s.k}">`; if (s.text) return esc(answers[s.k] || 'Skip'); return (s.parts || [s]).map(f => esc(words(f))).join('<br>'); };
function loadAnswers() {
  answers = { ...me.answers, ...(store.get('answers') || {}) };
  answers.age_min ??= me.age_min; answers.age_max ??= me.age_max;
  for (const f of FIELDS) if (f.many && answers[f.k]?.length > f.many) answers[f.k] = answers[f.k].slice(0, f.many); // older profiles could pick more
  if (me.note && draft.note !== me.note) { delete answers.photo; delete answers.selfie; draft.note = me.note; store.set('draft', draft); }
}
let unsaved = 0; // answers wait on the phone and go up four at a time, or when the person leaves
const saveAnswers = async () => { const { age_min, age_max, photo, selfie, ...a } = answers; await api.call('save_answers', { p_answers: a, p_age_min: +age_min, p_age_max: +age_max }); unsaved = 0; };
addEventListener('visibilitychange', () => { if (document.hidden && unsaved && answers) saveAnswers().catch(() => {}); });
async function answered(k, v) { if (k) answers[k] = v; store.set('answers', answers); editing = null; fresh = !calm; unsaved++; if (unsaved > 3) await saveAnswers(); await draw(); fresh = false; }

/* ---------- drawing ---------- */
const PRIVATE = ['home', 'profile', 'account', 'report', 'admin'];
const seen = {}; // photos already fetched, so the admin tabs don't ask again
const thumbs = () => { for (const i of document.querySelectorAll('[data-path]')) { const p = i.dataset.path; (shown === 'admin' ? seen[p] ||= api.photo(p) : api.photo(p, true)).then(u => { if (u) { i.src = u; i.hidden = false; } }); } };
async function draw() {
  clearInterval(poll); line?.close(); line = null;
  if (api === visitor && !LOOK.includes(location.hash)) await connect();
  let [r, tab] = (location.hash.slice(1) || (me ? 'home' : 'start')).split('/');
  if (!S[r] || ['tonight', 'chat', 'input'].includes(r)) r = me ? 'home' : 'start';
  if (PRIVATE.includes(r) && !me) r = 'signin';
  if (r === 'admin' && !me.is_admin || r === 'report' && !reporting) r = 'home';
  if (r === 'account' && !me.joined || r === 'join' && me?.joined) r = 'home';
  if (r === 'profile' && ['review', 'banned'].includes(me.status)) r = 'home';
  if (r === 'home' && me.joined) { match = await api.call('tonight'); if (match?.id !== draw.id) { writing = false; askAt = 0; if (draw.id) api.forget(); draw.id = match?.id; } }
  if (r === 'profile' && me.joined && !answers) loadAnswers();
  if (r === 'signin' && me) r = 'home';
  if (r === 'home' && !me.joined) r = 'join';
  if (r === 'join') { count(api, me ? 'form' : 'start', src); if (me && !draft.name) draft.name = ((await api.who()).name || '').split(' ')[0].slice(0, 40); }
  const moved = r !== shown; shown = r; document.title = 'afterhours';
  app.className = r === 'start' ? 'land' : r === 'admin' ? 'admin' : ['join', 'signin'].includes(r) ? 'entry' : 'narrow' + (r === 'home' && match && match.their_answer == null ? ' tonight' : '');
  app.innerHTML = top(r) + `<div id="body">${S[r]()}</div>`;
  if (moved) scrollTo(0, 0);
  if (r === 'start') { reveal(); pile(); }
  if (r === 'admin') { desk ||= await import('./admin.js'); A.tab = desk.isTab(tab) ? tab : 'overview'; await admin(moved); }
  if (r === 'account') thumbs();
  if (r === 'profile') { thumbs(); if (here() || editing != null) scrollTo({ top: document.body.scrollHeight, behavior: moved || calm ? 'auto' : 'smooth' }); }
  if (r === 'home' && match) await openMatch();
}
// The prints are loose: drag them with a mouse, tap one on a phone to bring it to the top
function pile() {
  let z = 5; const box = $('#pile');
  box.addEventListener('pointerdown', e => {
    const p = e.target.closest('.print'); if (!p) return; const x0 = e.clientX, y0 = e.clientY, [ox, oy] = (p.dataset.at || '0,0').split(',').map(Number); let moved = 0; p.classList.remove('drop');
    const put = (x, y) => { p.dataset.at = `${x},${y}`; p.style.transform = `translate(${x}px,${y}px) rotate(var(--r))`; };
    const move = m => { const dx = m.clientX - x0, dy = m.clientY - y0; moved = Math.max(moved, Math.abs(dx) + Math.abs(dy)); if (moved > 4) { p.classList.add('held'); p.style.zIndex = ++z; put(ox + dx, oy + dy); } };
    const up = () => { p.classList.remove('held'); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (moved <= 4) { p.style.zIndex = ++z; if (!calm) p.animate([{ scale: 1 }, { scale: 1.06 }, { scale: 1 }], { duration: 260, easing: 'ease-out' }); } };
    if (e.pointerType === 'mouse') { e.preventDefault(); addEventListener('pointermove', move); } addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
}
function reveal() { // bubbles arrive as you scroll; without support everything is simply there
  if (calm || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  app.classList.add('wait'); document.querySelectorAll('.rise').forEach(e => io.observe(e));
}

/* ---------- live chat ---------- */
async function openMatch() {
  msgs = []; const id = match.id;
  api.photo(match.photo || match.blur, true).then(u => { if (u) for (const f of document.querySelectorAll('#face, [data-face]')) f.src = u; });
  line = api.live(id, changed => sync(changed).catch(() => {}), showTyping);
  if (api.demo) await sync(); // the live line's first answer brings the messages. Below: the safety net, only while that line is down
  poll = setInterval(() => { if (!document.hidden && !line?.joined()) sync(true).catch(() => {}); }, 15000);
}
function showTyping() { const t = $('#typing'); if (!t) return; t.hidden = false; stick(); clearTimeout(showTyping.t); showTyping.t = setTimeout(() => t.hidden = true, 5500); }
const nearEnd = () => innerHeight + scrollY > document.body.scrollHeight - 260;
const stick = force => { if (force || nearEnd()) scrollTo({ top: document.body.scrollHeight, behavior: calm ? 'auto' : 'smooth' }); };
let busy = null, again = false;
async function sync(check) { // one fetch at a time; a poke during a fetch means fetch once more
  if (busy) { again = again || check || true; return busy; }
  busy = work(check); try { await busy; } finally { busy = null; }
  if (again) { again = false; return sync(true); }
}
async function work(check) {
  if (!match || shown !== 'home') return;
  const id = match.id, was = [match.state, match.their_answer != null].join();
  if (check || match.their_answer == null) {
    const now = await api.call('tonight');
    if (shown !== 'home' || match?.id !== id) return;
    if (now?.id !== id || [now.state, now.their_answer != null].join() !== was) {
      const kept = $('#m-body')?.value, typing = writing && now?.id === id; me = await api.call('me');
      if (typing && now.their_answer == null) return;
      setTimeout(() => draw().then(() => { if (kept && $('#m-body')) $('#m-body').value = kept; }).catch(() => {})); return;
    }
  }
  if (match.their_answer == null) return;
  const got = (await api.call('chat', { p_match: id, p_after: msgs.at(-1)?.id || 0 })).filter(m => !msgs.some(x => x.id === m.id));
  const box = $('#msgs'); if (!box || match?.id !== id || !got.length) return;
  const first = !msgs.length, end = first ? got.length > 1 : nearEnd();
  for (const m of got) { msgs.push(m); if (m.mine) box.querySelector('.sending')?.remove(); else $('#typing').hidden = true; bubble(m.body, m.mine, first ? '' : m.mine ? '' : 'pop'); }
  if (end) stick(true); if (document.hidden && got.some(m => !m.mine)) document.title = `(${got.filter(m => !m.mine).length}) ${match.name}`;
}
function bubble(text, mine, c = '') { const d = document.createElement('div'); d.className = `bub ${mine ? 'you' : ''} ${c}`; d.textContent = text; $('#msgs').append(d); return d; }
document.addEventListener('visibilitychange', () => { if (!document.hidden) { document.title = 'afterhours'; } });

const refresh = async () => { me = await api.signedIn() ? await api.call('me') : null; if (real) store.set('in', me ? 1 : null); };
const go = async h => { if (location.hash === '#' + h) await draw(); else location.hash = h; };

/* ---------- photos: shrunk on the phone, which also strips location data ---------- */
async function shrink(file, size = 1000) {
  const url = URL.createObjectURL(file), img = new Image(); img.src = url;
  try { await img.decode(); } catch { throw new Error('Yeh photo nahi khuli. JPG ya PNG try karo.'); }
  const s = Math.min(1, size / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.max(1, img.width * s); c.height = Math.max(1, img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
  return new Promise(r => c.toBlob(r, 'image/jpeg', .84));
}
let picked = null;
const preview = k => { const e = $('#pv-' + k); e.style.backgroundImage = `url("${URL.createObjectURL(picked)}")`; e.classList.add('has'); };

/* ---------- what forms do ---------- */
const joinNow = d => api.call('join_waitlist', { p_name: d.name, p_dob: d.dob, p_gender: d.gender, p_meet: MEET[d.meet], p_intention: d.intention, p_zone: d.zone, p_source: src.source, p_medium: src.medium, p_campaign: src.campaign });
const bad = (id, t) => { const e = document.getElementById(id) || $(`[name=${id}]`); e?.focus({ preventScroll: true }); e?.closest('.field, fieldset')?.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); throw Object.assign(new Error(t), { at: e }); };
const old = dob => { const [y, m, d] = dob.split('-').map(Number), n = new Date(); return n.getFullYear() - y - (n.getMonth() + 1 < m || n.getMonth() + 1 === m && n.getDate() < d ? 1 : 0); };
const forms = {
  async join(f) {
    const { ok, ...d } = f; d.name = d.name.trim(); Object.assign(draft, d); store.set('draft', draft);
    if (d.name.length < 2) bad('j-name', 'Apna naam likho.');
    if (!d.dob) bad('j-dob', 'Date of birth chuno.');
    if (old(d.dob) < 18) bad('j-dob', 'afterhours sirf 18 ya usse upar walon ke liye hai.');
    if (!d.gender) bad('gender', 'Batao tum kaun ho.'); if (!d.zone) bad('j-zone', 'Apna area chuno.');
    if (!d.meet) bad('meet', 'Kisse milna hai, woh chuno.'); if (!d.intention) bad('intention', 'Dosti ya dating, ek chuno.');
    if (!ok) bad('j-ok', 'House rules aur privacy note se agree karo.');
    await joinNow(draft); draft = {}; store.set('draft', draft); await refresh(); await go('home');
  },
  async step(f) {
    const s = steps()[here()];
    if (s.o || s.parts) { for (const p of s.parts || [s]) if (!picks[p.k].size) throw new Error(s.parts ? `${p.q}: ek toh chuno.` : 'Kam se kam ek chuno.');
      for (const p of s.parts || [s]) answers[p.k] = p.many ? [...picks[p.k]] : [...picks[p.k]][0]; return answered(); }
    if (s.text) return answered(s.k, f.text.trim());
    if (!picked) throw new Error(s.k === 'photo' ? 'Pehle photo chuno.' : 'Pehle selfie lo.');
    await api.upload(`${me.id}/${s.k}.jpg`, await shrink(picked)); if (s.k === 'photo') await api.upload(`${me.id}/blur.jpg`, await shrink(picked, 16));
    picked = null; await answered(s.k, 1);
  },
  async finish(f) {
    Object.assign(answers, { age_min: +f.min, age_max: +f.max });
    await saveAnswers(); const w = me.status === 'waitlist'; if (w) await api.call('submit_profile');
    store.set('answers', null); answers = null; await refresh(); await go('home'); toast(w ? 'Bhej diya' : 'Save ho gaya');
  },
  async answer(f) { if (!f.body.trim()) throw new Error('Ek line toh likho.'); await api.call('answer_first', { p_match: match.id, p_body: f.body }); writing = false; await draw(); },
  async send(f, el) { // the bubble shows at once, then the saved message takes its place
    const t = f.body.trim(); if (!t) return; el.reset(); grow(); const b = bubble(t, true, 'sending pop'); stick(true);
    try { await api.call('send_message', { p_match: match.id, p_body: t }); await sync(); }
    catch (x) { b.remove(); const m = $('#m-body'); if (m && !m.value) m.value = t; throw x; }
  },
  async report(f) { if (!reporting.reason) throw new Error('Kya hua, woh chuno.'); await api.call('report', { p_match: reporting.id, p_reason: reporting.reason, p_details: f.details }); reporting = null; await refresh(); await go('home'); toast('Report mil gayi. Hum padhenge.'); },
};
const grow = () => { const t = $('#m-body'); if (t) { t.style.height = 'auto'; t.style.height = Math.min(140, t.scrollHeight) + 'px'; t.style.overflowY = t.scrollHeight > 140 ? 'auto' : 'hidden'; } };
const sure = (b, t) => { if (b.dataset.sure) return true; b.dataset.sure = 1; b.textContent = t; return false; };
const only = b => { for (const x of b.parentNode.children) x.setAttribute('aria-pressed', x === b); };
const acts = {
taste(b) { const t = $('#taste'), [mine, hers] = TASTE[b.dataset.i], box = b.closest('.opts'); t.classList.add('done'); box.className = 'msgs'; box.innerHTML = `<p class="bub you pop">${mine}</p><p class="bub pop p5">${hers}</p>`; box.tabIndex = -1; box.focus({ preventScroll: true }); },
  async write() { writing = true; await draw(); scrollTo(0, 0); $('#a-body').focus({ preventScroll: true }); },
  async unwrite() { writing = false; await draw(); },
  hint() { const l = asks(match), t = $('#m-body'); t.value = l[askAt++ % l.length]; grow(); t.focus(); },
  async invite() { if (api.demo) return toast('On the live site, this copies your link'); await navigator.clipboard.writeText(link('friend', 'invite')); toast('Link copy ho gaya'); },
  async pick(b) { const s = steps()[here()], { f, v } = b.dataset, F = FIELDS.find(x => x.k === f), P = picks[f];
    if (!F.many) { P.clear(); P.add(v); only(b); return s.parts ? undefined : answered(f, v); }
    if (P.has(v)) P.delete(v); else if (P.size >= F.many) return toast(`Bas ${F.many}. Pehle ek hatao.`); else P.add(v);
    b.setAttribute('aria-pressed', P.has(v)); if (!s.parts) $('#go').textContent = P.size ? `Bhejo (${P.size}/${F.many})` : 'Bhejo'; },
  async edit(b) { editing = +b.dataset.i; await draw(); },
  reason(b) { reporting.reason = b.dataset.v; only(b); },
  openpick: b => openPick(b),
  async google(b) { b.disabled = true; try { await api.google(b.dataset.to); await refresh(); await go(b.dataset.to.slice(1)); } catch (x) { b.disabled = false; sorry = ''; $('.err').textContent = x.message; } },
  async copyout() { await navigator.clipboard.writeText(link(src.source, src.medium, src.campaign) + '&to=join'); toast('Link copy ho gaya. Browser mein paste karo.'); },
  async selfie() { const b = await selfie(() => api.call('new_pose'), api.demo && 'img/sample-clear.webp'); if (!b) return; picked = b; preview('selfie'); $('#go').focus(); },
  filter(b) { A.f = b.dataset.v; return admin(false); },
  async person(b) { A.sel = b.dataset.id || null; if (A.sel && A.tab !== 'people') { A.f = 'all'; A.q = ''; return go('admin/people'); } const y = scrollY; await admin(false); scrollTo(0, y); if (A.sel) $('.detail [data-act=person]').focus({ preventScroll: true }); },
  lsrc(b) { A.l.s = b.dataset.v; only(b); $('#lout').textContent = link(A.l.s, A.l.m, A.l.c); }, lspot(b) { A.l.m = b.dataset.v; only(b); $('#lout').textContent = link(A.l.s, A.l.m, A.l.c); },
  async copylink() { await navigator.clipboard.writeText($('#lout').textContent); toast('Link copied'); },
  keep: () => choose('keep'), move: () => choose('move'),
  async end(b) { if (!sure(b, 'Pakka? Phir se tap karo')) return; await api.call('end_chat', { p_match: match.id }); await refresh(); await draw(); },
  report(b) { reporting = { id: b.dataset.id }; return go('report'); },
  suggest() { const s = match.shared, t = $('#m-body'); t.value = `Milte hain? ${s.evenings[0] || 'Is weekend'}, ${s.places[0] || 'kisi acche café mein'}, shaam 6 baje?`; grow(); t.focus(); },
  async pause() { await api.call('set_paused', { p_paused: !me.paused }); await refresh(); await draw(); },
  async signout() { await api.signOut(); me = match = answers = editing = null; store.set('answers', null); await go('start'); },
  async delete(b) { if (!sure(b, 'Tap again to delete everything')) return; await api.call('delete_me'); store.set('draft', null); draft = {}; await acts.signout(); toast('Account deleted'); },
  async live(b) { if (!sure(b, admin.h.live ? 'Tap again to close' : 'Tap again to open to everyone')) return; await api.call('admin_set_live', { p_live: !admin.h.live }); await refresh(); await admin(); },
  async run() {
    const n = await api.call('admin_run'); admin.h = await api.call('admin_home'); const w = desk.waiting(admin.h);
    A.ran = n ? `${n} new ${n === 1 ? 'match' : 'matches'} made.` : w.length ? `No new matches. ${esc(w[0].name)}: ${esc(desk.whyNone(admin.h, w[0]))}. The full list is below.` : 'No new matches. Everyone approved already has someone.';
    await admin(false); A.ran = '';
  },
  async emails() { const l = admin.h.people.filter(p => p.status === 'approved').map(p => p.email).join(', '); await navigator.clipboard.writeText(l); toast('Copied. Paste them in Bcc, not To.'); },
  async approve(b) { const id = b.dataset.id; await api.call('admin_set_status', { p_user: id, p_status: 'approved', p_note: null }); await admin(); },
  async retry(b) { const id = b.dataset.id; await api.call('admin_set_status', { p_user: id, p_status: 'waitlist', p_note: 'We couldn’t match your photo and selfie. Please add new ones.' }); await admin(); },
  async ban(b) { if (!sure(b, 'Tap again to ban')) return; await api.call('admin_set_status', { p_user: b.dataset.id, p_status: 'banned', p_note: null }); if (b.dataset.rep) await api.call('admin_close_report', { p_id: +b.dataset.rep }); await admin(); },
  async closereport(b) { await api.call('admin_close_report', { p_id: +b.dataset.id }); await admin(); },
};
async function choose(c) { await api.call('decide', { p_match: match.id, p_choice: c }); match.my_choice = c; for (const k of ['keep', 'move']) $(`[data-act=${k}]`).setAttribute('aria-pressed', k === c); toast(c === 'keep' ? 'Chalne do. 8 baje tak badal sakte ho.' : 'Theek hai. 8 baje tak badal sakte ho.'); }

app.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, b = f.querySelector('button.btn:not([type=button])') || {}, err = f.querySelector('.err'); if (b.disabled) return;
  if (f.dataset.form !== 'send') b.disabled = true; if (err) err.textContent = ''; f.querySelectorAll('.why').forEach(e => e.remove());
  try { await forms[f.dataset.form](Object.fromEntries(new FormData(f)), f); } catch (x) { f.querySelectorAll('.why').forEach(e => e.remove()); if (x.at && x.at.closest('.field, fieldset, .check')) { const w = document.createElement('p'); w.className = 'why err'; w.textContent = x.message; w.setAttribute('role', 'alert'); const h = x.at.closest('.field') || x.at.closest('.check') || x.at.closest('fieldset'); h.classList.contains('check') ? h.after(w) : h.append(w); } else err ? err.textContent = x.message : toast(x.message); } finally { b.disabled = false; }
});
app.addEventListener('click', async e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; try { await acts[b.dataset.act](b); } catch (x) { toast(x.message); } });
let told = 0;
app.addEventListener('input', e => {
  const t = e.target; if (t.closest('[data-form=join]') && t.name && t.name !== 'ok') { draft[t.name] = t.value; store.set('draft', draft); }
  if (t.id === 'p-min' || t.id === 'p-max') { const a = $('#p-min'), b = $('#p-max'); if (+a.value > +b.value) t === a ? a.value = b.value : b.value = a.value; const w = t.closest('.range'); w.style.setProperty('--a', a.value); w.style.setProperty('--b', b.value); $('#ageout').textContent = `${a.value} se ${b.value} saal`; $('#agehint').textContent = ageHint(+a.value, +b.value); }
  if (t.id === 'find') { A.q = t.value; const at = t.selectionStart; admin(false).then(() => { const f = $('#find'); f?.focus(); f?.setSelectionRange(at, at); }); }
  if (t.id === 'lcamp') { A.l.c = t.value; $('#lout').textContent = link(A.l.s, A.l.m, A.l.c); }
  if (t.id === 'm-body') { grow(); if (Date.now() - told > 4000 && t.value) { told = Date.now(); line?.typing(); } }
});
app.addEventListener('keydown', e => { if (e.target.id === 'm-body' && e.key === 'Enter' && !e.shiftKey && matchMedia('(pointer:fine)').matches) { e.preventDefault(); e.target.form.requestSubmit(); } });
app.addEventListener('change', async e => {
  const t = e.target;
  if (t.name === 'jump' && t.value) { answers = editing = null; store.set('answers', null); writing = false; insta = t.value === 'insta'; const h = api.jump[t.value](); await refresh(); return go(h || 'start'); }
  if (t.dataset.file && t.files[0]) { picked = t.files[0]; preview(t.dataset.file); }
});
addEventListener('hashchange', () => { editing = null; picked = null; return draw().catch(x => toast(x.message)); });

/* ---------- start ---------- */
// Someone just looking at the landing page needs no account and no database, so the sign-in library waits until they do.
const LOOK = ['', '#start', '#rules', '#privacy'];
const known = () => { try { return !!store.get('in') || Object.keys(localStorage).some(k => /^backend-.*auth-token/.test(k)) || store.get('light') == null && store.get('t-visit') != null; } catch { return true; } };
const visitor = { demo: false, photo: async () => '', forget() {}, call: async (fn, args) => { const r = await fetch(`${C.BACKEND_URL}/rest/rpc/${fn}`, { method: 'POST', keepalive: true, headers: { apikey: C.BACKEND_KEY, 'content-type': 'application/json' }, body: JSON.stringify(args) }); if (!r.ok) throw new Error('Internet check karo, phir dobara try karo.'); } };
async function connect() { api = await (await import(real ? './backend.js' : './demo.js')).connect(); if (api.failed()) sorry = 'Google sign in poora nahi hua. Dobara try karo.'; await refresh(); }
try {
  if (real && !known() && LOOK.includes(location.hash) && ![...new URLSearchParams(location.search)].length) { api = visitor; store.set('light', 1); } else await connect();
  await draw(); count(api, 'visit', src);
  if (real && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
} catch (x) { app.innerHTML = '<div class="sheet"><h2>afterhours didn’t load</h2><p>Check your connection, then reload the page.</p></div>'; console.error(x); }
