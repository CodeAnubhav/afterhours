// The team's dashboard: tabs on a phone, side menu and full table on a laptop.
import { GENDERS, INTENT, STEPS } from './options.js';
import { svg } from './ui.js';
import { PLACES, SPOTS, link } from './track.js';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const STATUS = { waitlist: 'Profile not finished', review: 'Waiting for photo check', approved: 'Approved', banned: 'Banned' };
const DAY = 864e5, zone = { timeZone: 'Asia/Kolkata' };
const date = t => t ? new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', ...zone }) : '';
const ago = t => { if (!t) return ''; const m = (Date.now() - new Date(t)) / 6e4; return m < 5 ? 'Now' : m < 60 ? `${Math.floor(m)} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : `${Math.floor(m / 1440)} d ago`; };
const plural = (n, w, ws = w + 's') => `${n} ${n === 1 ? w : ws}`;
const from = p => p.source ? [p.source, p.medium, p.campaign].filter(Boolean).join(' / ') : 'Not recorded';
const share = (x, y, k) => (x.answers?.[k] || []).some(v => (y.answers?.[k] || []).includes(v));

/* ---------- why people don't get a match: the same rules the database uses ---------- */
const open = (h, p) => h.pairs.find(m => m.state !== 'closed' && (m.a === p.id || m.b === p.id));
const blocked = (h, p) => p.status !== 'approved' ? 'not approved yet' : p.paused ? 'on a break' : Date.now() - new Date(p.seen) > 3 * DAY ? 'hasn’t opened the app in 3 days' : h.reports.some(r => r.reported === p.id) ? 'has an open report' : '';
const clash = (h, x, y) => h.pairs.some(m => m.a === x.id && m.b === y.id || m.a === y.id && m.b === x.id) ? 'already met'
  : !(x.meet.includes(y.gender) && y.meet.includes(x.gender)) ? 'who they want to meet' : x.intention !== y.intention ? 'one wants only friends, the other is open to dating'
  : y.age < x.age_min || y.age > x.age_max ? `age:${x.name} wants ${x.age_min} to ${x.age_max}, ${y.name} is ${y.age}` : x.age < y.age_min || x.age > y.age_max ? `age:${y.name} wants ${y.age_min} to ${y.age_max}, ${x.name} is ${x.age}`
  : !share(x, y, 'zones') ? 'no area in common' : !share(x, y, 'languages') ? 'no language in common' : '';
export function whyNone(h, p) {
  const b = blocked(h, p); if (b) return b[0].toUpperCase() + b.slice(1);
  const pool = h.people.filter(q => q.id !== p.id && !blocked(h, q) && !open(h, q));
  if (!pool.length) return 'Nobody else is free right now';
  const c = pool.map(q => clash(h, p, q)); if (c.some(x => !x)) return 'Has someone who fits. Will be matched at 8 pm';
  const age = c.find(x => x.startsWith('age:')), n = {}; c.forEach(x => { const k = x.startsWith('age:') ? 'age range' : x; n[k] = (n[k] || 0) + 1; });
  const [k] = Object.entries(n).filter(x => x[0] !== 'who they want to meet').sort((a, b) => b[1] - a[1])[0] || ['who they want to meet'];
  return k === 'age range' ? `Age range: ${age.slice(4)}` : `Doesn’t fit: ${k}`;
}
export const waiting = h => h.people.filter(p => p.status === 'approved' && !open(h, p));

/* ---------- pieces ---------- */
const TABS = [['overview', 'Overview', 'home'], ['people', 'People', 'users'], ['photos', 'Photos', 'photo'], ['reports', 'Reports', 'flag'], ['traffic', 'Traffic', 'chart']];
const answersOf = p => STEPS.filter(s => (s.o || s.text) && p.answers?.[s.k]?.length).map(s => { const v = p.answers[s.k]; return `<dt>${esc(s.q)}</dt><dd>${esc(Array.isArray(v) ? v.join(', ') : s.o && !Array.isArray(s.o) ? s.o[v] : v)}</dd>`; }).join('');
const face = p => p.status === 'waitlist' ? `<span class="face none" aria-hidden="true">${esc(p.name[0])}</span>` : `<img class="face" data-path="${esc(p.id)}/photo.jpg" alt="" width="44" height="44">`;
const partner = (h, p) => { const m = open(h, p); return m && h.people.find(q => q.id === (m.a === p.id ? m.b : m.a)); };
const bars = rows => { const max = Math.max(1, ...rows.map(r => r[1])); return `<ol class="bars">${rows.map(([l, n, t]) => `<li><span>${esc(l)}</span><i style="--w:${n / max * 100}%"></i><b>${n}</b>${t ? `<small>${esc(t)}</small>` : ''}</li>`).join('')}</ol>`; };

const V = {
  overview(h, A) {
    const on = h.people.filter(p => p.status !== 'banned'), n = g => on.filter(p => p.gender === g).length, ok = on.filter(p => p.status === 'approved').length, rev = on.filter(p => p.status === 'review').length, w = waiting(h), nb = n('nonbinary');
    const goal = 50, todo = [rev && `<a href="#admin/photos"><b>${plural(rev, 'photo')} to check</b><span>People can’t be matched until you do</span></a>`, h.reports.length && `<a href="#admin/reports"><b>${plural(h.reports.length, 'report')} to read</b><span>They get no matches until you’ve looked</span></a>`].filter(Boolean);
    return `<section class="sheet lead"><div><h2>${h.live ? 'afterhours is open' : `${on.length} of ${goal} on the waitlist`}</h2><p>${h.live ? 'New matches are made after 8 pm every day, for approved people who opened the app in the last three days.' : 'When you open, the first matches are made at the next 8 pm. Email everyone first.'}</p></div>
<div class="split" role="img" aria-label="${n('woman')} women, ${n('man')} men${nb ? `, ${nb} non-binary` : ''}"><i style="flex:${n('woman')}"></i><i style="flex:${n('man')}"></i>${nb ? `<i style="flex:${nb}"></i>` : ''}</div>
<dl class="nums"><div><dt>Women</dt><dd>${n('woman')}</dd></div><div><dt>Men</dt><dd>${n('man')}</dd></div>${nb ? `<div><dt>Non-binary</dt><dd>${nb}</dd></div>` : ''}<div><dt>Approved</dt><dd>${ok}</dd></div><div><dt>Matches made</dt><dd>${h.matches}</dd></div><div><dt>Both answered</dt><dd>${h.both_wrote}</dd></div><div><dt>Both kept going</dt><dd>${h.kept}</dd></div></dl>
<div class="row">${h.live ? '<button class="btn" data-act="run">Make matches now</button>' : ''}<button class="btn ${h.live ? 'line' : ''}" data-act="live">${h.live ? 'Close to the waitlist' : 'Open afterhours'}</button><button class="btn line" data-act="emails">Copy approved emails</button></div>${A.ran ? `<p class="ran" role="status">${A.ran}</p>` : ''}</section>
<section class="sheet"><h2>Needs you</h2><div class="todo">${todo.join('') || '<p>Nothing right now.</p>'}</div></section>
<section class="sheet"><h2>Approved, but no match (${w.length})</h2>${w.length ? `<ul class="plain">${w.slice(0, 12).map(p => `<li><button class="link" data-act="person" data-id="${esc(p.id)}">${esc(p.name)}, ${p.age}</button><span>${esc(whyNone(h, p))}</span></li>`).join('')}</ul>${w.length > 12 ? `<p class="small">And ${w.length - 12} more in People.</p>` : ''}` : '<p>Everyone approved has someone.</p>'}</section>`;
  },
  people(h, A) {
    const q = (A.q || '').toLowerCase(), f = A.f || 'all', list = h.people.filter(p => (f === 'all' || p.status === f) && (!q || `${p.name} ${p.email} ${p.zone}`.toLowerCase().includes(q))), sel = h.people.find(p => p.id === A.sel);
    const count = k => k === 'all' ? h.people.length : h.people.filter(p => p.status === k).length;
    return `<div class="tools"><input type="search" id="find" aria-label="Search people" placeholder="Name, email or area" value="${esc(A.q)}"><div class="pills" role="group" aria-label="Show">${[['all', 'All'], ['review', 'To check'], ['approved', 'Approved'], ['waitlist', 'Unfinished'], ['banned', 'Banned']].map(([k, t]) => `<button data-act="filter" data-v="${k}" aria-pressed="${f === k}">${t} ${count(k)}</button>`).join('')}</div></div>
<div class="two ${sel ? 'has' : ''}"><div class="tablebox"><table><thead><tr><th>Person</th><th>Area</th><th>Status</th><th>Now talking to</th><th>Came from</th><th>Last seen</th><th>Joined</th></tr></thead><tbody>${list.map(p => { const w = partner(h, p); return `<tr class="${p.id === A.sel ? 'on' : ''}"><td><button data-act="person" data-id="${esc(p.id)}">${face(p)}<span><b>${esc(p.name)}, ${p.age}</b><small>${esc(GENDERS[p.gender])}</small></span></button></td><td>${esc(p.zone)}</td><td><span class="tag ${p.status}">${STATUS[p.status]}</span></td><td>${w ? esc(w.name) : '<span class="dim">No one</span>'}</td><td>${esc(from(p))}</td><td>${ago(p.seen)}</td><td>${date(p.joined)}</td></tr>`; }).join('')}</tbody></table>${list.length ? '' : `<p class="empty">${h.people.length ? 'Nobody matches that.' : 'No one has joined yet. Share your link from Traffic.'}</p>`}</div>${sel ? V.person(h, sel) : ''}</div>`;
  },
  person(h, p) {
    const w = partner(h, p), past = h.pairs.filter(m => m.state === 'closed' && (m.a === p.id || m.b === p.id)).map(m => h.people.find(q => q.id === (m.a === p.id ? m.b : m.a))?.name || 'Deleted account');
    return `<aside class="sheet detail" aria-label="About ${esc(p.name)}"><div class="dhead"><h2>${esc(p.name)}, ${p.age}</h2><button class="round" data-act="person" data-id="" aria-label="Close">${svg('x')}</button></div>
${p.status === 'waitlist' ? '' : `<img class="big" data-path="${esc(p.id)}/photo.jpg" alt="Photo of ${esc(p.name)}" width="400" height="500">`}
<p><span class="tag ${p.status}">${STATUS[p.status]}</span></p>${p.status === 'approved' ? `<p><b>${w ? `Talking to ${esc(w.name)}` : 'No match:'}</b> ${w ? '' : esc(whyNone(h, p))}</p>` : ''}
<dl class="facts2"><dt>Email</dt><dd><a href="mailto:${esc(p.email)}">${esc(p.email)}</a></dd><dt>Is</dt><dd>${esc(GENDERS[p.gender])}, ${esc(p.zone)}</dd><dt>Wants to meet</dt><dd>${esc(p.meet.length > 1 ? 'Everyone' : p.meet[0] === 'woman' ? 'Women' : 'Men')}, ${p.age_min} to ${p.age_max}</dd><dt>Here for</dt><dd>${esc(INTENT[p.intention])}</dd><dt>Came from</dt><dd>${esc(from(p))}</dd><dt>Joined</dt><dd>${date(p.joined)}</dd><dt>Last seen</dt><dd>${ago(p.seen)}</dd>${past.length ? `<dt>Met before</dt><dd>${esc(past.join(', '))}</dd>` : ''}</dl>
${answersOf(p) ? `<details open><summary>Their answers</summary><dl class="facts2 long">${answersOf(p)}</dl></details>` : '<p>No answers yet.</p>'}
${p.status === 'approved' ? `<button class="link" data-act="ban" data-id="${esc(p.id)}">Ban ${esc(p.name)}</button>` : ''}</aside>`;
  },
  photos(h) {
    const l = h.people.filter(p => p.status === 'review');
    return l.length ? `<div class="checks">${l.map(p => `<article class="sheet"><h2>${esc(p.name)}, ${p.age}</h2><div class="pics"><figure><img data-path="${esc(p.id)}/photo.jpg" alt="Photo of ${esc(p.name)}" width="300" height="375"><figcaption>Profile photo</figcaption></figure><figure><img data-path="${esc(p.id)}/selfie.jpg" alt="Selfie of ${esc(p.name)}" width="300" height="375"><figcaption>Live selfie</figcaption></figure></div>
<ul class="facts"><li>Same person in both?</li><li>${p.pose ? `Holding up <b>${plural(p.pose, 'finger')}</b>?` : 'Fingers held up?'}</li><li>Clearly an adult?</li></ul>${p.answers?.about ? `<p>“${esc(p.answers.about)}”</p>` : ''}<p class="small">${esc(GENDERS[p.gender])}, ${esc(p.zone)}. ${esc(p.email)}</p>
<div class="row"><button class="btn" data-act="approve" data-id="${esc(p.id)}">Approve</button><button class="btn line" data-act="retry" data-id="${esc(p.id)}">Ask for new photos</button></div></article>`).join('')}</div>` : '<section class="sheet"><h2>No photos to check</h2><p>New profiles show up here once people finish their chat with Bolo.</p></section>';
  },
  reports: h => h.reports.length ? `<div class="checks">${h.reports.map(r => `<article class="sheet"><h2>${esc(r.reported_name)}: ${esc(r.reason)}</h2><p>Reported by ${esc(r.reporter_name)}, ${date(r.created_at)}</p>${r.details ? `<p>“${esc(r.details)}”</p>` : ''}<div class="log" tabindex="0" role="region" aria-label="Their chat">${r.chat.map(c => `<p><b>${esc(c.from)}:</b> ${esc(c.body)}</p>`).join('') || 'No messages.'}</div><div class="row">${r.reported ? `<button class="btn" data-act="ban" data-id="${esc(r.reported)}" data-rep="${r.id}">Ban ${esc(r.reported_name)}</button>` : ''}<button class="btn line" data-act="closereport" data-id="${r.id}">No action needed</button></div></article>`).join('')}</div>` : '<section class="sheet"><h2>No reports to read</h2><p>When someone reports a chat, a copy lands here.</p></section>',
  traffic(h, A) {
    const L = A.l ||= { s: PLACES[0][0], m: SPOTS[0][0], c: '' }, by = {}, days = {};
    const row = (s, m, c) => by[[s, m, c].join('|')] ||= { s, m, c, visit: 0, start: 0, form: 0, joined: 0, ok: 0 };
    for (const t of h.traffic) { row(t.source, t.medium, t.campaign)[t.step] += t.n; if (t.step === 'visit') days[t.day] = (days[t.day] || 0) + t.n; }
    const since = Date.now() - 30 * DAY; for (const p of h.people) if (p.source && new Date(p.joined) > since) { const r = row(p.source, p.medium || '', p.campaign || ''); r.joined++; if (p.status === 'approved') r.ok++; }
    const rows = Object.values(by).sort((a, b) => b.joined - a.joined || b.visit - a.visit), sum = k => rows.reduce((n, r) => n + r[k], 0), two = Array.from({ length: 14 }, (_, i) => { const d = new Date(Date.now() - (13 - i) * DAY), k = d.toLocaleDateString('en-CA', zone); return [d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', ...zone }), days[k] || 0]; });
    return `<section class="sheet"><h2>Where people drop off</h2><p class="small">Last 30 days. Each browser counts once a day.</p>${bars([['Opened the site', sum('visit')], ['Tapped join', sum('start')], ['Signed in with Google', sum('form')], ['Joined', sum('joined')], ['Approved', sum('ok')]])}</section>
<section class="sheet visits"><h2>Visits, last 14 days</h2>${bars(two)}</section>
<section class="sheet wide"><h2>Where they come from</h2>${rows.length ? `<div class="tablebox"><table class="t"><thead><tr><th>Source</th><th>Spot</th><th>Campaign</th><th>Visits</th><th>Tapped join</th><th>Signed in</th><th>Joined</th><th>Approved</th></tr></thead><tbody>${rows.map(r => `<tr><td><b>${esc(r.s)}</b></td><td>${esc(r.m)}</td><td>${esc(r.c)}</td><td data-l="Visits">${r.visit}</td><td data-l="Tapped">${r.start}</td><td data-l="Signed in">${r.form}</td><td data-l="Joined">${r.joined}</td><td data-l="Approved">${r.ok}</td></tr>`).join('')}</tbody></table></div>` : '<p>No visits counted yet. Post a link made below and check back.</p>'}</section>
<section class="sheet maker"><h2>Make a link to share</h2><p>Use a different link for every post, then see which one brings people.</p>${pills('Where', 'lsrc', PLACES, L.s)}${pills('Which spot', 'lspot', SPOTS, L.m)}<label class="field"><span>Name of the post or campaign (optional)</span><input type="text" id="lcamp" maxlength="40" placeholder="launch reel" value="${esc(L.c)}"></label><output id="lout">${esc(link(L.s, L.m, L.c))}</output><button class="btn" data-act="copylink">Copy link</button></section>`;
  },
};
const pills = (label, act, o, v) => `<div class="field"><span>${label}</span><div class="pills" role="group" aria-label="${label}">${o.map(([k, t]) => `<button data-act="${act}" data-v="${k}" aria-pressed="${k === v}">${t}</button>`).join('')}</div></div>`;

export function page(h, A, demo) {
  const badge = { photos: h.people.filter(p => p.status === 'review').length, reports: h.reports.length };
  return `<nav class="rail" aria-label="Admin">${TABS.map(([k, t, i]) => `<a href="#admin/${k}" ${A.tab === k ? 'aria-current="page"' : ''}>${svg(i)}<span>${t}</span>${badge[k] ? `<b aria-label="${badge[k]} waiting">${badge[k]}</b>` : ''}</a>`).join('')}</nav>
<div class="desk ${A.tab}"><h1>${TABS.find(t => t[0] === A.tab)[1]}${demo ? ' <small>sample data</small>' : ''}</h1>${V[A.tab](h, A)}</div>`;
}
export const isTab = t => TABS.some(x => x[0] === t);
