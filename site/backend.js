// The real backend: Amplify sign-in, and the database functions in migrations/.
import { BACKEND_URL, BACKEND_KEY } from './config.js';
import { createClient } from './vendor/amplify.js';
const SAY = { over_request_rate_limit: 'Bahut baar try kiya. Ek minute ruk ke dobara karo.' };
export async function connect() {
  const aws = createClient(BACKEND_URL, BACKEND_KEY);
  const ok = ({ data, error }) => { if (error) throw new Error(SAY[error.code] || (error.status === 0 ? 'Internet check karo, phir dobara try karo.' : error.status === 429 ? SAY.over_request_rate_limit : error.message) || 'Something went wrong. Try again.'); return data; };
  const call = async (fn, args) => ok(await aws.rpc(fn, args));
  const base64 = blob => new Promise((yes, no) => { const r = new FileReader(); r.onload = () => yes(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
  // Photos live in the database, so each is fetched once and then kept on this device until the match ends or the person signs out.
  const kept = () => window.caches?.open('ah-photos').catch(() => null), at = p => '/photo/' + p;
  const forget = () => window.caches?.delete('ah-photos').catch(() => {});
  return {
    demo: false, call, forget,
    signedIn: async () => !!ok(await aws.auth.getSession())?.session,
    who: async () => (await aws.auth.getSession()).data?.session?.user || {},
    google: async to => { const { url } = ok(await aws.auth.signIn.social({ provider: 'google', callbackURL: location.origin + location.pathname + to })); location.assign(url); return new Promise(() => {}); },
    // Google sent them back without signing them in (they pressed Cancel, or something failed)
    failed: () => { const e = aws.auth.getRedirectResult?.().error || new URLSearchParams(location.search).get('error'); if (e) history.replaceState(null, '', location.pathname + '#signin'); return !!e; },
    signOut: async () => { await forget(); return aws.auth.signOut(); },
    upload: async (path, blob) => { await call('save_photo', { p_kind: path.split('/')[1].replace('.jpg', ''), p_data: await base64(blob) }); await (await kept())?.delete(at(path)); },
    photo: async (path, keep) => {
      if (!path) return '';
      const box = keep && await kept(), had = await box?.match(at(path)); if (had) return URL.createObjectURL(await had.blob());
      const d = await call('get_photo', { p_path: path }).catch(() => null); if (!d) return '';
      const url = 'data:image/jpeg;base64,' + d; if (box) await box.put(at(path), new Response(Uint8Array.from(atob(d), c => c.charCodeAt(0)), { headers: { 'content-type': 'image/jpeg' } })).catch(() => {}); return url;
    },
    // Asks "anything new?" while the chat is on screen: every 2 seconds while you're both talking, then less and less.
    // The free plan allows 1,000,000 requests a month, so a quiet chat must stay quiet.
    live(match, onNews, onTyping) {
      let seen, state, up = false, timer, closed = false, fresh = Date.now(), busy = false;
      const gap = () => { const q = Date.now() - fresh; return q < 45e3 ? 2000 : q < 18e4 ? 5000 : q < 6e5 ? 12000 : 30000; };
      const ask = async () => {
        clearTimeout(timer); if (closed || busy) return; if (document.hidden) return; busy = true;
        try {
          const n = await call('news', { p_match: match }); if (closed) return; up = true;
          if (n.v !== seen) { const changed = state !== undefined && n.s !== state; seen = n.v; state = n.s; fresh = Date.now(); onNews(changed); }
          if (n.typing) { fresh = Date.now(); onTyping(); }
        } catch { up = false; } finally { busy = false; }
        if (!closed) timer = setTimeout(ask, gap());
      };
      const wake = () => { if (!document.hidden) { fresh = Date.now(); ask(); } };
      document.addEventListener('visibilitychange', wake); ask();
      return { joined: () => up, wake, typing: () => { const slow = gap() > 2000; fresh = Date.now(); call('im_typing', { p_match: match }).catch(() => {}); if (slow) ask(); }, close: () => { closed = true; clearTimeout(timer); document.removeEventListener('visibilitychange', wake); } };
    },
  };
}
