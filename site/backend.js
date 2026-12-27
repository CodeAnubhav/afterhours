// The real backend: Supabase login, functions, photo storage and live updates.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
export async function connect() {
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.50.0/+esm');
  const sb = createClient(SUPABASE_URL, SUPABASE_KEY);
  const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
  const files = sb.storage.from('photos');
  return {
    demo: false,
    signedIn: async () => !!(await sb.auth.getSession()).data.session,
    sendCode: async email => ok(await sb.auth.signInWithOtp({ email })),
    verify: async (email, token) => ok(await sb.auth.verifyOtp({ email, token, type: 'email' })),
    signOut: () => sb.auth.signOut({ scope: 'local' }),
    call: async (fn, args) => ok(await sb.rpc(fn, args)),
    upload: async (path, blob) => ok(await files.upload(path, blob, { upsert: true, contentType: 'image/jpeg' })),
    photo: async path => (await files.createSignedUrl(path, 3600)).data?.signedUrl || '',
    remove: async paths => ok(await files.remove(paths)),
    // Opens the private channel for one match. onPoke = "something changed, go and fetch it".
    live(match, onPoke, onTyping) {
      let joined = false;
      const ch = sb.channel('match:' + match, { config: { private: true, broadcast: { self: false } } })
        .on('broadcast', { event: 'poke' }, onPoke).on('broadcast', { event: 'typing' }, onTyping);
      const ready = sb.realtime.setAuth().then(() => ch.subscribe(s => { const was = joined; joined = s === 'SUBSCRIBED'; if (joined && !was) onPoke(); }), () => {});
      return { joined: () => joined, typing: () => joined && ch.send({ type: 'broadcast', event: 'typing', payload: {} }), close: () => ready.then(() => sb.removeChannel(ch)) };
    },
  };
}
