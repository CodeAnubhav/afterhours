// The real backend: Amplify sign-in, and the database functions in migrations/.
import { BACKEND_URL, BACKEND_KEY } from './config.js';
import { createClient } from './vendor/amplify.js';
export async function connect() {
  const aws = createClient(BACKEND_URL, BACKEND_KEY);
  const ok = ({ data, error }) => { if (error) throw new Error(error.message || 'Something went wrong. Try again.'); return data; };
  const call = async (fn, args) => ok(await aws.rpc(fn, args));
  const base64 = blob => new Promise((yes, no) => { const r = new FileReader(); r.onload = () => yes(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
  return {
    demo: false, call,
    signedIn: async () => !!ok(await aws.auth.getSession())?.session,
    sendCode: async email => ok(await aws.auth.emailOtp.sendVerificationOtp({ email })),
    verify: async (email, otp) => { if (!ok(await aws.auth.signIn.emailOtp({ email, otp }))?.session) throw new Error('That code didn’t work. Ask for a new one.'); },
    signOut: () => aws.auth.signOut(),
    upload: async (path, blob) => call('save_photo', { p_kind: path.split('/')[1].replace('.jpg', ''), p_data: await base64(blob) }),
    photo: async path => { const d = await call('get_photo', { p_path: path }).catch(() => null); return d ? 'data:image/jpeg;base64,' + d : ''; },
    // Asks "anything new?" while the chat is on screen: every 2 seconds, slowing to 6 when it goes quiet.
    live(match, onNews, onTyping) {
      let seen, up = false, timer, closed = false, fresh = Date.now();
      const ask = async () => {
        if (!document.hidden) try {
          const n = await call('news', { p_match: match }); if (closed) return; up = true;
          if (n.v !== seen) { seen = n.v; fresh = Date.now(); onNews(); }
          if (n.typing) { fresh = Date.now(); onTyping(); }
        } catch { up = false; }
        if (!closed) timer = setTimeout(ask, Date.now() - fresh < 120000 ? 2000 : 6000);
      };
      ask();
      return { joined: () => up, typing: () => { fresh = Date.now(); call('im_typing', { p_match: match }).catch(() => {}); }, close: () => { closed = true; clearTimeout(timer); } };
    },
  };
}
