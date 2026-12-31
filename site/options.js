// Every question in the profile chat, and what the app says back. Edit the words freely.
// Changing an option's text is safe. Changing a "k" is not: the matching uses it.
export const ZONES = ['Gurgaon', 'South Delhi', 'Central Delhi', 'West Delhi', 'North Delhi', 'East Delhi', 'Noida', 'Faridabad', 'Ghaziabad'];
export const GENDERS = { woman: 'Woman', man: 'Man', nonbinary: 'Non-binary' };
export const MEET = { women: ['woman'], men: ['man'], everyone: ['woman', 'man', 'nonbinary'] };
export const MEET_LABEL = { women: 'Women', men: 'Men', everyone: 'Sabse' };
export const INTENT = { friends: 'Sirf dosti', dating: 'Dosti pehle, dating ke liye open' };
const has = (a, x) => a.includes(x);

// many: how many they can pick at most. The database trims to the same numbers.
export const STEPS = [
  { k: 'phase', q: 'Life mein abhi kya chal raha hai?', o: { new_city: 'Sheher mein naye', far: 'Dost door ho gaye', new_job: 'Nayi job', change: 'Bahut kuch badla hai', people: 'Bas naye log chahiye' },
    r: a => ({ new_city: 'Welcome. Yahan sab kabhi na kabhi naye the.', far: 'Haan, sab Bangalore chale gaye na.', new_job: 'Badhai ho. Office ke bahar bhi log chahiye.', change: 'Hota hai. Aaram se.', people: 'Seedhi baat. Pasand aaya.' })[a] },
  { k: 'want', q: 'Kaisa insaan chahiye?', many: 2, o: ['Gehri baatein kare', 'Hasaye', 'Ghoomne chale', 'Khaane ka saathi', 'Dhyan se sune', 'Kuch naya sikhaye'], r: () => 'Theek hai, aisa hi dhoondhenge.' },
  { k: 'topics', q: 'Kis cheez pe ghanton baat ho sakti hai?', many: 3, o: ['Films aur shows', 'Startups', 'Khaana', 'Travel', 'Cricket', 'Football', 'Books', 'Rishte', 'Politics', 'Music', 'Art aur design', 'Tech', 'Astrology', 'Mental health', 'Office gossip'],
    r: a => has(a, 'Office gossip') ? 'Office gossip. Haan haan, sun rahe hain.' : has(a, 'Khaana') ? 'Khaana. Pehli meeting set hai.' : 'Yeh sabse kaam ka jawab tha.' },
  { k: 'sunday', q: 'Accha Sunday kaisa hota hai?', many: 3, o: ['Der tak sona', 'Lambi walk', 'Cooking', 'Dost ghar pe', 'Film', 'Gym ya run', 'Books', 'Sheher ghoomna', 'Gaming', 'Family'],
    r: a => has(a, 'Gym ya run') ? 'Sunday ko? Apni marzi se? Respect.' : has(a, 'Der tak sona') ? 'Sahi. Alarm ka kya kaam.' : 'Aisa Sunday hamein bhi chahiye.' },
  { k: 'places', q: 'Mann halka karne kahan jaate ho?', many: 3, o: ['Majnu ka Tilla', 'Safdarjung', 'Sunder Nursery', 'Cyber Hub', 'Hauz Khas Village', 'Lodhi Garden', 'Champa Gali', 'Humayunpur', 'Connaught Place', 'Khan Market', 'Galleria Market', '32nd Avenue', 'Dilli Haat', 'Chandni Chowk'],
    r: a => has(a, 'Majnu ka Tilla') ? 'MKT. Toh khaane ke liye door tak ja sakte ho. Noted.' : has(a, 'Sunder Nursery') || has(a, 'Lodhi Garden') ? 'Ped, dhoop, picnic. Samajh gaye.' : has(a, 'Cyber Hub') ? 'Cyber Hub. Manager se bhi wahin takra jaate honge.' : 'Acchi jagah hai.' },
  { k: 'music', q: 'Ghar jaate waqt kya bajta hai?', many: 3, o: ['Punjabi', 'Indie', 'Hip-hop', 'Purane gaane', 'Bollywood', 'Techno', 'Ghazals', 'Sufi', 'Rock', 'Lo-fi', 'K-pop', 'Classical'],
    r: a => has(a, 'Ghazals') ? 'Metro mein ghazal. Matlab feelings toh hain.' : has(a, 'Techno') ? 'Mangalwar ko techno. Theek hai, judge nahi karenge.' : has(a, 'Purane gaane') ? 'Purane gaane. Dil se nostalgic.' : 'Is playlist ka link maangne wale aayenge.' },
  { k: 'style', q: 'Aur tum kaise ho?', parts: [
    { k: 'pace', q: 'Plan banana', o: { planner: 'Pehle se plan', spontaneous: '7 baje dekhenge' } },
    { k: 'talk', q: 'Baat-cheet mein', o: { talker: 'Bolna zyada', listener: 'Sunna zyada', depends: 'Insaan pe depend' } }],
    r: a => a.pace === 'spontaneous' ? 'Full chaos. Pasand aaya.' : 'Chalo, koi toh table book karta hai.' },
  { k: 'when', q: 'Milna ho toh kab, kahan?', parts: [
    { k: 'evenings', q: 'Free shaam', many: 7, o: { Monday: 'Mon', Tuesday: 'Tue', Wednesday: 'Wed', Thursday: 'Thu', Friday: 'Fri', Saturday: 'Sat', Sunday: 'Sun' } },
    { k: 'zones', q: 'Yahan tak aa sakte ho', many: 9, o: ZONES },
    { k: 'languages', q: 'Bhasha', many: 10, o: ['Hindi', 'English', 'Punjabi', 'Haryanvi', 'Bengali', 'Tamil', 'Malayalam', 'Telugu', 'Marathi', 'Urdu'] }], r: () => 'Theek hai, yaad rahega.' },
  { k: 'about', q: 'Do line mein, tumhara dost tumhare baare mein kya bolega?', text: 300, optional: 1, long: 1, ph: 'Jaise: bahut late reply karti hai, par aati zaroor hai', r: a => a ? 'Dost sahi hai.' : 'Theek hai, milke pata chalega.' },
  { k: 'photo', q: 'Ab ek photo. Normal Tuesday wali, shaadi wali nahi.', r: () => 'Pehle dhundhli dikhegi. Dono ke jawab ke baad saaf.' },
  { k: 'selfie', q: 'Aur ek selfie, abhi ki. Isse team check karti hai ki tum asli ho.', r: () => 'Ho gaya. Yeh sirf team dekhegi, aur check ke baad delete.' },
];
// Every single answer, with grouped ones opened up
export const FIELDS = STEPS.flatMap(s => s.parts || [s]);
export const label = (k, v) => { const o = FIELDS.find(f => f.k === k)?.o; return o && !Array.isArray(o) ? o[v] || v : v; };
export const REASONS = ['Rude ya abusive', 'Sexual messages', 'Fake profile', 'Paise maange', 'Unsafe laga', 'Under 18', 'Kuch aur'];

// Things to ask, made from what two people share.
export const asks = m => {
  const { places, music, topics, evenings } = m.shared, t = { 'Khaana': 'Is mahine sabse accha kya khaya?', 'Films aur shows': 'Kaunsi film aaj raat phir se dekh sakte ho?', 'Travel': 'Kal nikalna ho toh kahan jaoge?', 'Cricket': 'Kaunsa match aaj bhi yaad aata hai?', 'Books': 'Kaunsi book sabko padhne bolte ho?', 'Office gossip': 'Ek office story sunao, naam mat lena.', 'Astrology': 'Sign kya hai, aur kitna sach hai?', 'Startups': 'Notes mein kaunsa idea pada hai?', 'Rishte': 'Dosti mein sabse zaroori kya lagta hai?' };
  return [places.includes('Majnu ka Tilla') && 'Rank karo: jhol, steamed, fried.', ...topics.map(x => t[x]), m.song && `“${m.song}” kahan se mila?`, places[0] && `${places[0]} pehli baar kiske saath gaye the?`, music[0] && `${music[0]} ka ek gaana jo aaj raat sunna chahiye?`,
    m.pace === 'spontaneous' && 'Last minute ka sabse accha plan kaunsa tha?', evenings[0] && `${evenings[0]} ki shaam kaisi jaati hai?`, 'Aane wale dino mein kis cheez ka wait hai?', '10 saal ki age mein kya banna tha?'].filter(Boolean);
};
