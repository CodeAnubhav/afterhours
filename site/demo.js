// Preview backend: sample people, nothing leaves this browser tab.
const P = { sample: 'img/sample-clear.webp', 'sample-blur': 'img/sample-soft.webp', mine: 'img/sample-soft.webp' };
const wait = ms => new Promise(r => setTimeout(r, ms));
export function connect() {
  let poke = () => {}, typing = () => {};
  const D = { on: false, live: false, me: null, m: null, msgs: [], files: {}, ended: null, reports: [], people: [], pairs: [], traffic: [], pose: 0 };
  const names = [['Ananya', 'woman', 24], ['Kabir', 'man', 26], ['Ritika', 'woman', 23], ['Dev', 'man', 28], ['Sana', 'woman', 27], ['Ira', 'woman', 21, 18, 23], ['Megha', 'woman', 25], ['Arjun', 'man', 24], ['Tanvi', 'woman', 26], ['Vikram', 'man', 29], ['Rohit', 'man', 25], ['Neel', 'man', 30]];
  const back = (d, h = 0) => new Date(Date.now() - d * 864e5 - h * 36e5).toISOString(), FROM = [['ig-raahiclub', 'reel', 'launch'], ['ig-framesbyrajj', 'story', ''], ['ig-raahiclub', 'bio', ''], ['friend', 'invite', ''], ['direct', '', '']];
  const st = ['review', 'approved', 'approved', 'approved', 'waitlist', 'approved', 'approved', 'review', 'approved', 'waitlist', 'approved', 'banned'];
  D.people = names.map(([name, gender, age, min = 20, max = 30], i) => ({ id: 's' + i, name, gender, age, meet: [gender === 'man' ? 'woman' : 'man'], zone: ['Gurgaon', 'South Delhi', 'Noida', 'Gurgaon'][i % 4], intention: i === 6 ? 'friends' : 'dating', status: st[i], email: name.toLowerCase() + '@example.com', age_min: min, age_max: max, paused: false, pose: 1 + i % 4,
    source: FROM[i % 5][0], medium: FROM[i % 5][1], campaign: FROM[i % 5][2], joined: back(i * 1.6, 3), approved: back(i), seen: back(i === 8 ? 5 : 0, i * 2.4),
    answers: st[i] === 'waitlist' ? {} : { places: ['Cyber Hub', 'Sunder Nursery'], music: ['Indie', 'Purane gaane'], pace: i % 2 ? 'planner' : 'spontaneous', talk: 'listener', topics: ['Films aur shows', 'Khaana'], evenings: ['Thursday', 'Saturday'], zones: i === 10 ? ['Noida'] : ['Gurgaon', 'South Delhi'], languages: ['Hindi', 'English'], phase: ['new_city', 'far', 'new_job', 'people'][i % 4], want: i % 2 ? ['Hasaye', 'Ghoomne chale'] : ['Gehri baatein kare', 'Dhyan se sune'], sunday: ['Lambi walk', 'Film'], about: 'Late reply karti hai, par jab karti hai toh poora essay.'.replace(/karti/g, gender === 'man' ? 'karta' : 'karti') } }));
  D.pairs = [{ a: 's1', b: 's2', state: 'open', at: back(0, 2), answered: true }, { a: 's3', b: 's8', state: 'closed', at: back(3), answered: true }];
  D.traffic = []; for (let i = 0; i < 14; i++) FROM.forEach(([source, medium, campaign], k) => { const day = new Date(Date.now() - i * 864e5).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }), n = Math.round([31, 12, 9, 5, 7][k] * (1 + Math.sin(i * 1.7 + k)) / (1 + i / 9)); if (n) D.traffic.push({ day, source, medium, campaign, step: 'visit', n }, { day, source, medium, campaign, step: 'start', n: Math.round(n * [.3, .4, .5, .7, .2][k]) }, { day, source, medium, campaign, step: 'form', n: Math.round(n * [.3, .4, .5, .7, .2][k] * .7) }); });
  D.reports = [{ id: 1, reported: 's9', reporter_name: 'Sana', reported_name: 'Vikram', reason: 'Paise maange', details: 'Doosre din hi UPI number bhej diya.', created_at: back(0, 6), chat: [{ from: 'Vikram', body: 'Yaar ek help chahiye thi' }, { from: 'Sana', body: 'Haan bolo?' }, { from: 'Vikram', body: '2000 bhej do, kal wapas kar dunga' }] }];
  const eight = () => { const d = new Date(); d.setHours(20, 0, 0, 0); while (d - Date.now() < 432e5) d.setDate(d.getDate() + 1); return d.toISOString(); };
  const both = m => { const has = (k, d) => { const mine = D.me.answers[k] || []; const s = d.filter(x => mine.includes(x)); return mine.length ? s : d.slice(0, 2); };
    return { places: has('places', ['Majnu ka Tilla', 'Sunder Nursery', 'Humayunpur']), music: has('music', ['Indie', 'Purane gaane']), topics: has('topics', ['Films aur shows', 'Khaana']), evenings: has('evenings', ['Thursday', 'Saturday']), phase: D.me.answers.phase === 'new_city' ? 'new_city' : null }; };
  const replies = ['Haha okay, yeh expect nahi kiya tha.', 'Ruko, poori story sunao.', 'Same. Mujhe laga sirf mere saath hota hai.', 'Thursday ko time pe nikalna hai. MKT chalein?'];
  const F = {
    me: () => ({ id: 'me', joined: !!D.me, live: D.live, is_admin: true, ...D.me, ended: D.ended }),
    join_waitlist: a => { const b = new Date(a.p_dob), n = new Date(); const age = n.getFullYear() - b.getFullYear() - (n < new Date(n.getFullYear(), b.getMonth(), b.getDate()));
      if (age < 18) throw new Error('afterhours is only for people who are 18 or older.');
      D.me = { name: a.p_name, age, gender: a.p_gender, meet: a.p_meet, intention: a.p_intention, zone: a.p_zone, age_min: Math.max(18, age - 5), age_max: Math.min(60, age + 5), answers: {}, status: 'waitlist', note: null, paused: false }; },
    new_pose: () => D.pose = D.pose % 5 + 1, track: () => null,
    save_answers: a => { Object.assign(D.me, { answers: a.p_answers, age_min: a.p_age_min, age_max: a.p_age_max }); },
    submit_profile: () => { if (!D.files['me/photo.jpg'] || !D.files['me/selfie.jpg']) throw new Error('Add both your photo and your selfie.'); D.me.status = 'review'; },
    set_paused: a => { D.me.paused = a.p_paused; },
    delete_me: () => { D.me = D.m = null; D.on = false; },
    tonight: () => D.live && D.me?.status === 'approved' && D.m ? { ...D.m, shared: both(), intention: D.me.intention } : null,
    answer_first: async a => { D.m.my_answer = a.p_body; const m = D.m; setTimeout(() => { m.their_answer = 'Landlady ka kutta ab seedhiyon pe mera wait karta hai. Deadline ka usko kisi ne nahi bataya, usko bas pata hai.'; m.photo = 'sample'; poke(true); }, 3000); },
    chat: a => D.msgs.filter(x => x.id > a.p_after),
    send_message: a => { D.msgs.push({ id: D.msgs.length + 1, mine: true, body: a.p_body, at: new Date().toISOString() });
      const n = D.msgs.filter(x => x.mine).length; setTimeout(() => typing(), 700); setTimeout(() => { D.msgs.push({ id: D.msgs.length + 1, mine: false, body: replies[(n - 1) % 4], at: new Date().toISOString() }); poke(); }, 2600); },
    decide: a => { D.m.my_choice = a.p_choice; },
    end_chat: () => { D.ended = { id: D.m.id, name: D.m.name }; D.m = null; },
    report: a => { D.reports.push({ id: Date.now(), reporter_name: D.me.name, reported_name: 'Meher', reason: a.p_reason, details: a.p_details, chat: D.msgs.map(m => ({ from: m.mine ? D.me.name : 'Meher', body: m.body })) }); F.end_chat(); },
    admin_home: () => ({ live: D.live, people: D.people, reports: D.reports, pairs: D.pairs, traffic: D.traffic, matches: D.pairs.length, both_wrote: 2, kept: 1 }),
    admin_set_live: a => { D.live = a.p_live; },
    admin_set_status: a => { D.people.find(p => p.id === a.p_user).status = a.p_status; },
    admin_close_report: a => { D.reports = D.reports.filter(r => r.id !== a.p_id); },
    admin_run: () => 0,
  };
  const arrive = () => { D.live = true; D.me.status = 'approved'; D.msgs = []; D.ended = null;
    D.m = { id: 'demo', state: 'open', question: 'Is hafte ki sabse chhoti si acchi cheez kya thi?', starts_at: new Date().toISOString(), expires_at: eight(), name: 'Meher', age: 24, zone: 'South Delhi', about: 'Kaam ke liye do saal pehle aayi, CP mein aaj bhi kho jaati hoon. Voice notes mein acchi, small talk mein zero.', song: 'Kho Gaye Hum Kahan', pace: 'spontaneous', talk: 'listener', my_answer: null, their_answer: null, photo: null, blur: 'sample-blur', my_choice: null }; };
  const someone = () => { D.on = true; if (!D.me) F.join_waitlist({ p_name: 'Rohan', p_dob: '2001-05-14', p_gender: 'man', p_meet: ['woman'], p_intention: 'dating', p_zone: 'Gurgaon' }); if (!D.me.answers.places) D.me.answers = { phase: 'new_city', want: ['Hasaye', 'Khaane ka saathi'], places: ['Sunder Nursery', 'Cyber Hub', 'Humayunpur'], music: ['Indie', 'Purane gaane'], song: 'Kho Gaye Hum Kahan', pace: 'spontaneous', talk: 'listener', sunday: ['Lambi walk', 'Cooking'], topics: ['Films aur shows', 'Khaana'], evenings: ['Thursday', 'Saturday'], zones: ['Gurgaon', 'South Delhi'], languages: ['Hindi', 'English'], about: 'Bahut late reply karta hai, par aata zaroor hai.' }; };
  const api = {
    demo: true,
    signedIn: async () => D.on,
    who: async () => ({ name: 'Rohan Mehta' }), google: async () => { D.on = true; }, failed: () => false, signOut: async () => { D.on = false; },
    call: async (fn, a) => { await wait(60); return JSON.parse(JSON.stringify((await F[fn](a)) ?? null)); },
    upload: async (p, b) => { D.files[p] = URL.createObjectURL(b); },
    forget() {}, photo: async p => P[p] || D.files[p] || (p === 'me/photo.jpg' ? 'img/sample-me.webp' : P.mine),
    live: (id, onPoke, onTyping) => { poke = onPoke; typing = onTyping; return { joined: () => true, typing() {}, close() { poke = typing = () => {}; } }; },
    jump: { // the preview bar
      start: () => { D.on = false; D.me = D.m = null; D.live = false; return ''; },
      google: () => { api.jump.start(); return 'join'; }, insta: () => { api.jump.start(); return 'join'; },
      join: () => { api.jump.start(); D.on = true; return 'join'; },
      questions: () => { api.jump.waitlist(); D.me.answers = {}; return 'profile'; },
      selfie: () => { api.jump.waitlist(); Object.assign(D.me, { age_min: 22, age_max: 29, answers: { places: ['Sunder Nursery'], music: ['Indie'], song: '', pace: 'planner', talk: 'listener', sunday: ['Lambi walk'], topics: ['Khaana'], evenings: ['Thursday'], zones: ['Gurgaon'], languages: ['Hindi'], about: '', phase: 'new_city', want: ['Hasaye'], photo: 1 } }); D.files['me/photo.jpg'] = P.mine; return 'profile'; },
      waitlist: () => { someone(); D.live = false; D.me.status = 'waitlist'; D.m = null; return 'home'; },
      match: () => { someone(); arrive(); return 'home'; },
      chat: () => { const h = api.jump.week(); D.m.state = 'open'; D.m.starts_at = new Date().toISOString(); return h; },
      week: () => { someone(); arrive(); Object.assign(D.m, { state: 'going', starts_at: new Date(Date.now() - 8 * 864e5).toISOString(), my_answer: 'Ek chai wala mila jo raat 1 baje tak khula rehta hai.', their_answer: 'Landlady ka kutta ab seedhiyon pe mera wait karta hai.', photo: 'sample' });
        D.msgs = [['1 baje tak? Kahan hai yeh, aur mujhe abhi kyun pata chal raha hai', 0], ['Sikanderpur metro ke peeche. Do kursi, ek uncle.', 1], ['Ek uncle hi sahi number hai uncles ka.', 0]].map(([body, mine], i) => ({ id: i + 1, body, mine: !!mine, at: new Date().toISOString() })); return 'home'; },
      admin: () => { someone(); return 'admin'; },
    },

  };
  return api;
}
