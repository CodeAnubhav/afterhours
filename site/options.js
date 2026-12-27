// Every question in the profile chat, and what Bolo's side says back. Edit the words freely.
// Changing an option's text is safe. Changing a "k" is not: the matching uses it.
export const ZONES = ['Gurgaon', 'South Delhi', 'Central Delhi', 'West Delhi', 'North Delhi', 'East Delhi', 'Noida', 'Faridabad', 'Ghaziabad'];
export const GENDERS = { woman: 'Woman', man: 'Man', nonbinary: 'Non-binary' };
export const MEET = { women: ['woman'], men: ['man'], everyone: ['woman', 'man', 'nonbinary'] };
export const MEET_LABEL = { women: 'Women', men: 'Men', everyone: 'Sabse' };
export const INTENT = { friends: 'Sirf dosti', dating: 'Dosti pehle, dating ke liye open' };
const has = (a, x) => a.includes(x);

export const STEPS = [
  { k: 'places', q: 'Mann halka karne kahan jaate ho?', many: 1, o: ['Majnu ka Tilla', 'Safdarjung', 'Sunder Nursery', 'Cyber Hub', 'Hauz Khas Village', 'Lodhi Garden', 'Champa Gali', 'Humayunpur', 'Connaught Place', 'Khan Market', 'Galleria Market', '32nd Avenue', 'Dilli Haat', 'Chandni Chowk'],
    r: a => has(a, 'Majnu ka Tilla') ? 'MKT. Toh khaane ke liye door tak ja sakte ho. Noted.' : has(a, 'Sunder Nursery') || has(a, 'Lodhi Garden') ? 'Ped, dhoop, picnic. Samajh gaye.' : has(a, 'Cyber Hub') ? 'Cyber Hub. Manager se bhi wahin takra jaate honge.' : 'Acchi jagah hai.' },
  { k: 'music', q: 'Ghar jaate waqt kya bajta hai?', many: 1, o: ['Punjabi', 'Indie', 'Hip-hop', 'Purane gaane', 'Bollywood', 'Techno', 'Ghazals', 'Sufi', 'Rock', 'Lo-fi', 'K-pop', 'Classical'],
    r: a => has(a, 'Ghazals') ? 'Metro mein ghazal. Matlab feelings toh hain.' : has(a, 'Techno') ? 'Mangalwar ko techno. Theek hai, judge nahi karenge.' : has(a, 'Purane gaane') ? 'Purane gaane. Dil se nostalgic.' : 'Is playlist ka link maangne wale aayenge.' },
  { k: 'song', q: 'Abhi kaunsa ek gaana repeat pe hai?', text: 80, optional: 1, ph: 'Gaana aur artist', r: a => a ? 'Sun ke dekhte hain.' : 'Koi baat nahi, secret rehne do.' },
  { k: 'pace', q: 'Pehle se plan, ya 7 baje dekhenge?', o: { planner: 'Pehle se plan', spontaneous: '7 baje dekhenge' }, r: a => a === 'planner' ? 'Chalo, koi toh table book karta hai.' : 'Full chaos. Pasand aaya.' },
  { k: 'talk', q: 'Baat-cheet mein zyada kya?', o: { talker: 'Bolna', listener: 'Sunna', depends: 'Insaan pe depend' }, r: a => a === 'listener' ? 'Sunne wale kam milte hain. Accha hai.' : a === 'talker' ? 'Toh kisi sunne wale ko dhoondhte hain.' : 'Fair hai.' },
  { k: 'sunday', q: 'Accha Sunday kaisa hota hai?', many: 1, o: ['Der tak sona', 'Lambi walk', 'Cooking', 'Dost ghar pe', 'Film', 'Gym ya run', 'Books', 'Sheher ghoomna', 'Gaming', 'Family'],
    r: a => has(a, 'Gym ya run') ? 'Sunday ko? Apni marzi se? Respect.' : has(a, 'Der tak sona') ? 'Sahi. Alarm ka kya kaam.' : 'Aisa Sunday hamein bhi chahiye.' },
  { k: 'topics', q: 'Kis cheez pe ghanton baat ho sakti hai?', many: 1, o: ['Films aur shows', 'Startups', 'Khaana', 'Travel', 'Cricket', 'Football', 'Books', 'Rishte', 'Politics', 'Music', 'Art aur design', 'Tech', 'Astrology', 'Mental health', 'Office gossip'],
    r: a => has(a, 'Office gossip') ? 'Office gossip. Haan haan, sun rahe hain.' : has(a, 'Khaana') ? 'Khaana. Pehli meeting set hai.' : 'Yeh sabse kaam ka jawab tha.' },
  { k: 'evenings', q: 'Kaunsi shaam aksar free hoti hai?', many: 1, o: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], r: a => a.length > 4 ? 'Itni free shaamein. Raaz kya hai?' : 'Theek hai, yaad rahega.' },
  { k: 'zones', q: 'Milne ke liye kahan tak aa sakte ho?', many: 1, o: ZONES, r: () => 'Wahi log dikhenge jo pahunch sakein.' },
  { k: 'languages', q: 'Kis bhasha mein aaram se baat hoti hai?', many: 1, o: ['Hindi', 'English', 'Punjabi', 'Haryanvi', 'Bengali', 'Tamil', 'Malayalam', 'Telugu', 'Marathi', 'Urdu'], r: () => 'Badhiya.' },
  { k: 'food', q: 'Khaane mein?', o: { veg: 'Veg', egg: 'Veg aur egg', nonveg: 'Sab kuch' }, r: a => a === 'nonveg' ? 'Sab kuch. Asaan hai.' : 'Theek hai, table usi hisaab se.' },
  { k: 'drink', q: 'Aur drinks?', o: { no: 'Nahi', sometimes: 'Kabhi kabhi', yes: 'Haan' }, r: () => 'Samajh gaye.' },
  { k: 'about', q: 'Do line mein, tumhara dost tumhare baare mein kya bolega?', text: 300, optional: 1, long: 1, ph: 'Jaise: bahut late reply karti hai, par aati zaroor hai', r: a => a ? 'Dost sahi hai.' : 'Theek hai, milke pata chalega.' },
  { k: 'age', q: 'Kis umar ke logon se milna hai?', r: () => 'Ho gaya.' },
  { k: 'photo', q: 'Ab ek photo. Normal Tuesday wali, shaadi wali nahi.', r: () => 'Pehle dhundhli dikhegi. Dono ke jawab ke baad saaf.' },
  { k: 'selfie', q: 'Aur ek selfie, abhi ki. Isse team check karti hai ki tum asli ho.', r: () => 'Ho gaya. Yeh sirf team dekhegi, aur check ke baad delete.' },
];
export const REASONS = ['Rude ya abusive', 'Sexual messages', 'Fake profile', 'Paise maange', 'Unsafe laga', 'Under 18', 'Kuch aur'];

// Things to ask, made from what two people share.
export const asks = m => {
  const { places, music, topics, evenings } = m.shared, t = { 'Khaana': 'Is mahine sabse accha kya khaya?', 'Films aur shows': 'Kaunsi film aaj raat phir se dekh sakte ho?', 'Travel': 'Kal nikalna ho toh kahan jaoge?', 'Cricket': 'Kaunsa match aaj bhi yaad aata hai?', 'Books': 'Kaunsi book sabko padhne bolte ho?', 'Office gossip': 'Ek office story sunao, naam mat lena.', 'Astrology': 'Sign kya hai, aur kitna sach hai?', 'Startups': 'Notes mein kaunsa idea pada hai?', 'Rishte': 'Dosti mein sabse zaroori kya lagta hai?' };
  return [places.includes('Majnu ka Tilla') && 'Rank karo: jhol, steamed, fried.', ...topics.map(x => t[x]), m.song && `“${m.song}” kahan se mila?`, places[0] && `${places[0]} pehli baar kiske saath gaye the?`, music[0] && `${music[0]} ka ek gaana jo aaj raat sunna chahiye?`,
    m.pace === 'spontaneous' && 'Last minute ka sabse accha plan kaunsa tha?', evenings[0] && `${evenings[0]} ki shaam kaisi jaati hai?`, 'Aane wale dino mein kis cheez ka wait hai?', '10 saal ki age mein kya banna tha?'].filter(Boolean);
};
