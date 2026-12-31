// Icons: Phosphor (MIT). Then the shared picker, used for every dropdown and date, and the live selfie camera.
const icon = {
  google: '<path d="M228,128a100,100,0,1,1-22.86-63.64,12,12,0,0,1-18.51,15.28A76,76,0,1,0,203.05,140H128a12,12,0,0,1,0-24h88A12,12,0,0,1,228,128Z"/>',
  user: '<path d="M234.38,210a123.36,123.36,0,0,0-60.78-53.23,76,76,0,1,0-91.2,0A123.36,123.36,0,0,0,21.62,210a12,12,0,1,0,20.77,12c18.12-31.32,50.12-50,85.61-50s67.49,18.69,85.61,50a12,12,0,0,0,20.77-12ZM76,96a52,52,0,1,1,52,52A52.06,52.06,0,0,1,76,96Z"/>',
  back: '<path d="M228,128a12,12,0,0,1-12,12H69l51.52,51.51a12,12,0,0,1-17,17l-72-72a12,12,0,0,1,0-17l72-72a12,12,0,0,1,17,17L69,116H216A12,12,0,0,1,228,128Z"/>',
  send: '<path d="M208.49,120.49a12,12,0,0,1-17,0L140,69V216a12,12,0,0,1-24,0V69L64.49,120.49a12,12,0,0,1-17-17l72-72a12,12,0,0,1,17,0l72,72A12,12,0,0,1,208.49,120.49Z"/>',
  down: '<path d="M216.49,104.49l-80,80a12,12,0,0,1-17,0l-80-80a12,12,0,0,1,17-17L128,159l71.51-71.52a12,12,0,0,1,17,17Z"/>',
  cal: '<path d="M208,28H188V24a12,12,0,0,0-24,0v4H92V24a12,12,0,0,0-24,0v4H48A20,20,0,0,0,28,48V208a20,20,0,0,0,20,20H208a20,20,0,0,0,20-20V48A20,20,0,0,0,208,28ZM68,52a12,12,0,0,0,24,0h72a12,12,0,0,0,24,0h16V76H52V52ZM52,204V100H204V204Z"/>',
  cam: '<path d="M208,52H182.42L170,33.34A12,12,0,0,0,160,28H96a12,12,0,0,0-10,5.34L73.57,52H48A28,28,0,0,0,20,80V192a28,28,0,0,0,28,28H208a28,28,0,0,0,28-28V80A28,28,0,0,0,208,52Zm4,140a4,4,0,0,1-4,4H48a4,4,0,0,1-4-4V80a4,4,0,0,1,4-4H80a12,12,0,0,0,10-5.34L102.42,52h51.15L166,70.66A12,12,0,0,0,176,76h32a4,4,0,0,1,4,4ZM128,84a48,48,0,1,0,48,48A48.05,48.05,0,0,0,128,84Zm0,72a24,24,0,1,1,24-24A24,24,0,0,1,128,156Z"/>',
  x: '<path d="M208.49,191.51a12,12,0,0,1-17,17L128,145,64.49,208.49a12,12,0,0,1-17-17L111,128,47.51,64.49a12,12,0,0,1,17-17L128,111l63.51-63.52a12,12,0,0,1,17,17L145,128Z"/>',
  users: '<path d="M125.18,156.94a64,64,0,1,0-82.36,0,100.23,100.23,0,0,0-39.49,32,12,12,0,0,0,19.35,14.2,76,76,0,0,1,122.64,0,12,12,0,0,0,19.36-14.2A100.33,100.33,0,0,0,125.18,156.94ZM44,108a40,40,0,1,1,40,40A40,40,0,0,1,44,108Zm206.1,97.67a12,12,0,0,1-16.78-2.57A76.31,76.31,0,0,0,172,172a12,12,0,0,1,0-24,40,40,0,1,0-10.3-78.67,12,12,0,1,1-6.16-23.19,64,64,0,0,1,57.64,110.8,100.23,100.23,0,0,1,39.49,32A12,12,0,0,1,250.1,205.67Z"/>',
  photo: '<path d="M208,28H48A20,20,0,0,0,28,48V208a20,20,0,0,0,20,20H208a20,20,0,0,0,20-20V48A20,20,0,0,0,208,28Zm-4,24v63.72L186.14,97.86a20,20,0,0,0-28.28,0L52,203.72V52ZM85.66,204,172,117.66l32,32V204ZM76,96a20,20,0,1,1,20,20A20,20,0,0,1,76,96Z"/>',
  flag: '<path d="M40.14,46.88A12,12,0,0,0,36,56V224a12,12,0,0,0,24,0V181.72c22.84-17.12,42.1-9.12,70.68,5,16.23,8,34.74,17.2,54.8,17.2,14.72,0,30.28-4.94,46.38-18.88A12,12,0,0,0,236,176V56a12,12,0,0,0-19.86-9.07c-24.71,21.41-44.53,13.31-74.82-1.68C113.19,31.27,78.17,13.94,40.14,46.88ZM212,170.26c-22.84,17.13-42.1,9.11-70.68-5C118.16,153.76,90.33,140,60,153.87V61.69c22.84-17.12,42.1-9.12,70.68,5,16.23,8,34.74,17.2,54.8,17.2A63,63,0,0,0,212,78.08Z"/>',
  chart: '<path d="M224,196h-4V40a12,12,0,0,0-12-12H152a12,12,0,0,0-12,12V76H96A12,12,0,0,0,84,88v36H48a12,12,0,0,0-12,12v60H32a12,12,0,0,0,0,24H224a12,12,0,0,0,0-24ZM164,52h32V196H164Zm-56,48h32v96H108ZM60,148H84v48H60Z"/>',
  home: '<path d="M222.14,105.85l-80-80a20,20,0,0,0-28.28,0l-80,80A19.86,19.86,0,0,0,28,120v96a12,12,0,0,0,12,12h64a12,12,0,0,0,12-12V164h24v52a12,12,0,0,0,12,12h64a12,12,0,0,0,12-12V120A19.86,19.86,0,0,0,222.14,105.85ZM204,204H164V152a12,12,0,0,0-12-12H104a12,12,0,0,0-12,12v52H52V121.65l76-76,76,76Z"/>',
  copy: '<path d="M216,28H88A12,12,0,0,0,76,40V76H40A12,12,0,0,0,28,88V216a12,12,0,0,0,12,12H168a12,12,0,0,0,12-12V180h36a12,12,0,0,0,12-12V40A12,12,0,0,0,216,28ZM156,204H52V100H156Zm48-48H180V88a12,12,0,0,0-12-12H100V52H204Z"/>',
  check: '<path d="M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z"/>',
  ig: '<path d="M128,80a48,48,0,1,0,48,48A48.05,48.05,0,0,0,128,80Zm0,72a24,24,0,1,1,24-24A24,24,0,0,1,128,152ZM176,20H80A60.07,60.07,0,0,0,20,80v96a60.07,60.07,0,0,0,60,60h96a60.07,60.07,0,0,0,60-60V80A60.07,60.07,0,0,0,176,20Zm36,156a36,36,0,0,1-36,36H80a36,36,0,0,1-36-36V80A36,36,0,0,1,80,44h96a36,36,0,0,1,36,36ZM196,76a16,16,0,1,1-16-16A16,16,0,0,1,196,76Z"/>',
  eye: '<path d="M251,123.13c-.37-.81-9.13-20.26-28.48-39.61C196.63,57.67,164,44,128,44S59.37,57.67,33.51,83.52C14.16,102.87,5.4,122.32,5,123.13a12.08,12.08,0,0,0,0,9.75c.37.82,9.13,20.26,28.49,39.61C59.37,198.34,92,212,128,212s68.63-13.66,94.48-39.51c19.36-19.35,28.12-38.79,28.49-39.61A12.08,12.08,0,0,0,251,123.13Zm-46.06,33C183.47,177.27,157.59,188,128,188s-55.47-10.73-76.91-31.88A130.36,130.36,0,0,1,29.52,128,130.45,130.45,0,0,1,51.09,99.89C72.54,78.73,98.41,68,128,68s55.46,10.73,76.91,31.89A130.36,130.36,0,0,1,226.48,128,130.45,130.45,0,0,1,204.91,156.12ZM128,84a44,44,0,1,0,44,44A44.05,44.05,0,0,0,128,84Zm0,64a20,20,0,1,1,20-20A20,20,0,0,1,128,148Z"/>',
  eyeoff: '<path d="M56.88,31.93A12,12,0,1,0,39.12,48.07l16,17.65C20.67,88.66,5.72,121.58,5,123.13a12.08,12.08,0,0,0,0,9.75c.37.82,9.13,20.26,28.49,39.61C59.37,198.34,92,212,128,212a131.34,131.34,0,0,0,51-10l20.09,22.1a12,12,0,0,0,17.76-16.14ZM128,188c-29.59,0-55.47-10.73-76.91-31.88A130.69,130.69,0,0,1,29.52,128c5.27-9.31,18.79-29.9,42-44.29l90.09,99.11A109.33,109.33,0,0,1,128,188Zm123-55.12c-.36.81-9,20-28,39.16a12,12,0,1,1-17-16.9A130.48,130.48,0,0,0,226.48,128a130.36,130.36,0,0,0-21.57-28.12C183.46,78.73,157.59,68,128,68c-3.35,0-6.7.14-10,.42a12,12,0,1,1-2-23.91c3.93-.34,8-.51,12-.51,36,0,68.63,13.67,94.49,39.52,19.35,19.35,28.11,38.8,28.48,39.61A12.08,12.08,0,0,1,251,132.88Z"/>',
};
export const svg = (k, size = 22) => `<svg width="${size}" height="${size}" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">${icon[k]}</svg>`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const nice = iso => { const [y, m, d] = (iso || '').split('-'); return d ? `${+d} ${MONTHS[m - 1]} ${y}` : ''; };

/* ---------- picker ---------- */
const lists = {};
// kind: 'list' (o = [[value, text]]) or 'date'. The chosen value sits in a hidden field, so forms read it as usual.
export function field({ id, name, label, kind = 'list', o, value = '', ph, tone = '' }) {
  lists[id] = { kind, o, label };
  const text = kind === 'date' ? nice(value) : o.find(x => x[0] === value)?.[1];
  return `<div class="field"><span id="${id}-l">${label}</span><button type="button" class="pick ${tone} ${text ? '' : 'blank'}" id="${id}" data-act="openpick" aria-haspopup="dialog" aria-labelledby="${id}-l ${id}-t"><span id="${id}-t">${esc(text || ph)}</span>${svg(kind === 'date' ? 'cal' : 'down', 20)}</button><input type="hidden" name="${name}" value="${esc(value)}"></div>`;
}
const box = () => { let d = document.getElementById('picker'); if (!d) { d = document.createElement('dialog'); d.id = 'picker'; document.body.append(d); d.addEventListener('click', e => { if (e.target === d) d.close(); }); } return d; };
const col = (n, label, o, v) => `<fieldset class="col"><legend class="${n === 'v' ? 'sr' : ''}">${label}</legend><div class="scroll">${o.map(([k, t]) => `<label><input type="radio" name="${n}" value="${esc(k)}" ${String(k) === String(v) ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('')}</div></fieldset>`;
export function openPick(btn) {
  const L = lists[btn.id], hid = btn.nextElementSibling, d = box(), now = new Date();
  const set = v => { hid.value = v; const t = L.kind === 'date' ? nice(v) : L.o.find(x => x[0] === v)[1]; btn.firstElementChild.textContent = t; btn.classList.remove('blank'); d.close(); hid.dispatchEvent(new Event('input', { bubbles: true })); hid.dispatchEvent(new Event('change', { bubbles: true })); };
  if (L.kind === 'date') {
    let [y, m, dd] = (hid.value || `${now.getFullYear() - 24}-01-01`).split('-').map(Number);
    d.innerHTML = `<form class="pickin dates"><h2>${esc(L.label)}</h2><div class="cols">${col('d', 'Din', Array.from({ length: 31 }, (_, i) => [i + 1, i + 1]), dd)}${col('m', 'Mahina', MONTHS.map((t, i) => [i + 1, t.slice(0, 3)]), m)}${col('y', 'Saal', Array.from({ length: 63 }, (_, i) => [now.getFullYear() - 18 - i, now.getFullYear() - 18 - i]), y)}</div><button class="btn wide" id="setdate"></button></form>`;
    const f = d.firstElementChild, fix = () => { const max = new Date(+f.y.value, +f.m.value, 0).getDate(); for (const r of f.elements.d) { r.disabled = +r.value > max; if (r.disabled && r.checked) f.elements.d[max - 1].checked = true; } f.querySelector('#setdate').textContent = `${f.elements.d.value} ${MONTHS[f.m.value - 1]} ${f.y.value} set karo`; };
    f.addEventListener('change', fix); fix();
    f.onsubmit = e => { e.preventDefault(); set([f.y.value, f.m.value.padStart(2, 0), f.elements.d.value.padStart(2, 0)].join('-')); };
  } else {
    d.innerHTML = `<form class="pickin"><h2>${esc(L.label)}</h2>${col('v', L.label, L.o, hid.value)}</form>`;
    const f = d.firstElementChild; let key = false; // a tap chooses at once; with arrow keys you look first, then press Enter
    f.addEventListener('keydown', e => { key = e.key !== 'Enter' && e.key !== ' '; if (!key && f.elements.v.value) { e.preventDefault(); set(f.elements.v.value); } });
    f.addEventListener('pointerdown', () => key = false);
    f.addEventListener('click', e => { if (e.target.matches('input') && !key) set(e.target.value); });
    f.onsubmit = e => e.preventDefault();
  }
  d.showModal(); btn.setAttribute('aria-expanded', 'true'); d.onclose = () => { btn.removeAttribute('aria-expanded'); btn.focus(); };
  if (innerWidth >= 700) { const r = btn.getBoundingClientRect(), w = Math.max(r.width, L.kind === 'date' ? 400 : 260); d.style.width = w + 'px'; const h = d.offsetHeight, below = r.bottom + 8, above = r.top - h - 8; Object.assign(d.style, { left: Math.max(12, Math.min(r.left, innerWidth - w - 12)) + 'px', top: (below + h < innerHeight - 12 ? below : above > 12 ? above : Math.max(12, innerHeight - h - 12)) + 'px' }); } else d.removeAttribute('style');
  for (const s of d.querySelectorAll('.scroll')) { const c = s.querySelector(':checked')?.parentNode; if (c) s.scrollTop = c.offsetTop - s.clientHeight / 2 + c.offsetHeight / 2; }
}

/* ---------- live selfie: the camera only, never the gallery ---------- */
const FINGERS = ['', 'Ek ungli', 'Do ungliyan', 'Teen ungliyan', 'Chaar ungliyan', 'Paanchon ungliyan'];
export async function selfie(newPose, sample) {
  const n = await newPose(), d = document.createElement('dialog'); d.className = 'camera'; d.setAttribute('aria-label', 'Live selfie'); document.body.append(d);
  let stream, blob = null;
  const off = () => stream?.getTracks().forEach(t => t.stop());
  return new Promise(done => {
    const close = b => { off(); d.close(); d.remove(); done(b); };
    d.addEventListener('cancel', e => { e.preventDefault(); close(null); });
    const live = async () => {
      blob = null;
      d.innerHTML = `<div class="cam"><button type="button" class="round" data-c="x" aria-label="Camera band karo">${svg('x')}</button><video autoplay playsinline muted></video><div class="oval"><span class="stamp" aria-hidden="true">${new Date().toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"})}</span></div><div class="camlow"><p class="bub">${FINGERS[n]} dikhao, chehre ke paas.</p><button type="button" class="shutter" data-c="shoot" aria-label="Selfie lo" disabled></button></div></div>`;
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw 0;
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false });
        if (!d.isConnected) return off();
        const v = d.querySelector('video'); v.srcObject = stream; await v.play().catch(() => {}); d.querySelector('.shutter').disabled = false;
      } catch (x) {
        if (!d.isConnected) return;
        const ig = /Instagram|FBAN|FBAV/.test(navigator.userAgent);
        d.innerHTML = `<div class="nocam"><h2>Camera nahi khula</h2><p>${ig ? 'Instagram ke andar camera aksar nahi khulta. Upar ke menu se “Open in browser” chuno, wahan sign in karke yahin se shuru karo.' : x?.name === 'NotAllowedError' ? 'Browser ko camera ki permission do, phir dobara try karo.' : 'Isi link ko phone ke Chrome ya Safari mein kholo.'}</p><p>Selfie live hi leni hoti hai, gallery se nahi. Isi se sab safe rehta hai.</p><button type="button" class="btn sun wide" data-c="again">Dobara try karo</button><button type="button" class="btn line wide" data-c="link">Link copy karo</button>${sample ? '<button type="button" class="btn line wide" data-c="sample">Preview: sample selfie lo</button>' : ''}<button type="button" class="link" data-c="x">Baad mein</button></div>`;
      }
    };
    d.addEventListener('click', async e => {
      const c = e.target.closest('[data-c]')?.dataset.c; if (!c) return;
      if (c === 'x') close(null); if (c === 'again') live(); if (c === 'use') close(blob);
      if (c === 'link') { await navigator.clipboard.writeText(location.origin + location.pathname).catch(() => {}); e.target.textContent = 'Link copy ho gaya'; }
      if (c === 'sample') close(await (await fetch(sample)).blob());
      if (c === 'shoot') {
        const v = d.querySelector('video'), s = Math.min(1, 1000 / Math.max(v.videoWidth, v.videoHeight)), k = document.createElement('canvas');
        k.width = v.videoWidth * s; k.height = v.videoHeight * s; k.getContext('2d').drawImage(v, 0, 0, k.width, k.height);
        blob = await new Promise(r => k.toBlob(r, 'image/jpeg', .86)); off();
        d.innerHTML = `<div class="cam"><img src="${URL.createObjectURL(blob)}" alt="Abhi li hui selfie"><div class="camlow"><p class="bub">Chehra aur ${FINGERS[n].toLowerCase()} saaf dikh rahe hain?</p><div class="row two"><button type="button" class="btn line" data-c="again">Phir se</button><button type="button" class="btn sun" data-c="use">Yahi bhejo</button></div></div></div>`;
      }
    });
    d.showModal(); live();
  });
}
