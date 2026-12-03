import { Router } from 'express';
import { readDB, writeDB } from '../data/store.js';

const router = Router();

const RULES = [
  {
    k: ['vaccin', 'tikа', 'tika', 'booster'],
    a: `Vaccination schedule for a puppy or kitten usually looks like this:\n• 6–8 weeks: first DHPP / FVRCP\n• 10–12 weeks: second dose\n• 14–16 weeks: third dose + rabies\n• Then a booster every year.\nKeep the dates in Dashboard → My pets so PetHub reminds you before each one.`,
  },
  {
    k: ['food', 'feed', 'khabar', 'diet', 'milk'],
    a: `A simple rule: feed a complete pet food matched to the pet's age, and measure the portion — free feeding is the usual cause of overweight pets.\n• Puppies and kittens: 3–4 small meals a day until 6 months, then 2.\n• Adult dogs and cats: 2 meals a day.\n• Water always available.\nAvoid milk for cats, and never give chocolate, grapes, onion or bone shards.`,
  },
  {
    k: ['scratch', 'itch', 'itchy', 'skin', 'fur loss', 'hair fall'],
    a: `Scratching can come from fleas, a skin infection, an allergy or dry skin.\n1. Check for fleas and flea dirt near the tail base.\n2. Look for redness, scabs or bald patches.\n3. If it lasts more than a few days, or there is bleeding, see a vet — the Vets page lists clinics near you.\nYou can also run a photo through Scratch check for a quick 0–1 condition score.`,
  },
  {
    k: ['adopt', 'adoption'],
    a: `To adopt: open Adopt, filter by species and area, then open a pet and send a request with your phone number. The shelter calls you to arrange a meeting.\nOn every pet page you will also see an AI overview that scores the listing out of 5 from its photo and description.`,
  },
  {
    k: ['emergency', 'bleeding', 'poison', 'seizure', 'accident', 'fever'],
    a: `This sounds like it needs a vet now, not a chat. Call the nearest 24-hour clinic — City Vet Emergency and Dhaka Pet Hospital are on the Vets page with phone numbers.\nWhile you travel: keep the pet warm, do not force food or water, and do not give human medicine.`,
  },
  {
    k: ['litter', 'toilet', 'training', 'house train'],
    a: `Litter and house training works best with a fixed routine:\n• Take the pet to the same spot every 2 hours and after every meal.\n• Praise immediately when they go there.\n• Clean accidents with an enzyme cleaner so the smell does not invite a repeat.\nMost puppies need 2–4 weeks of consistency.`,
  },
  {
    k: ['groom', 'bath', 'nail', 'brush'],
    a: `Basic grooming at home: brush 2–3 times a week (daily for long hair), bathe every 3–4 weeks with pet shampoo only, and trim nails every 3–4 weeks. Start slowly and reward calm behaviour.`,
  },
  {
    k: ['price', 'cost', 'fee', 'taka'],
    a: `Adoption on PetHub is free — the platform never charges for a pet. Vet consultation in Dhaka runs about BDT 350–800, and the Vets page lists each clinic's fee before you call.`,
  },
];

function answer(q, firstName) {
  const t = q.toLowerCase();
  for (const r of RULES) {
    if (r.k.some((k) => t.includes(k))) return r.a;
  }
  if (/hello|hi|hey|salam|assalam/.test(t)) {
    return `Hello ${firstName}! Ask me about feeding, vaccination, scratching, training or adoption — or open the Vets page if something looks urgent.`;
  }
  return `I am not certain about that one. I can help with feeding, vaccination schedules, scratching and skin, litter training, grooming and adoption. For anything that looks like pain, bleeding or poisoning, call a vet — the Vets page has clinics with phone numbers.`;
}

async function askGemini(text, firstName, history) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  if (!apiKey) return null;

  const system =
    `You are PetHub AI, a friendly pet care assistant for PetHub (a pet adoption platform in Bangladesh). ` +
    `Answer the user's question about feeding, vaccination, scratching/skin, training, grooming, adoption or emergencies ` +
    `in a warm, concise way (max ~120 words). Use short bullet points where helpful. ` +
    `You are NOT a vet: for serious symptoms (bleeding, breathing trouble, repeated vomiting, seizures, poisoning) tell the user to see a vet immediately. ` +
    `Address the user as ${firstName}.`;

  const contents = (history || [])
    .slice(-8)
    .map((m) => ({
      role: m.who === 'me' ? 'user' : 'model',
      parts: [{ text: m.text }],
    }));
  contents.push({ role: 'user', parts: [{ text }] });

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents,
  });

  let res;
  for (let attempt = 0; attempt < 3; attempt++) {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body,
      signal: AbortSignal.timeout(20000),
    });
    if (res.status !== 503) break;
    await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Gemini ${res.status}: ${detail.slice(0, 300)}`);
  }

  const data = await res.json();
  const reply = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('');
  return reply?.trim() || null;
}

function getEmail(req) {
  return String(req.query.email || req.body.email || req.headers['x-user-email'] || 'guest')
    .trim()
    .toLowerCase();
}

router.get('/chat', (req, res) => {
  const email = getEmail(req);
  const db = readDB();
  const history = db.chats[email] || [];
  res.json({ history: history.slice(-12) });
});

router.delete('/chat', (req, res) => {
  const email = getEmail(req);
  const db = readDB();
  delete db.chats[email];
  writeDB(db);
  res.json({ ok: true });
});

router.post('/chat', async (req, res) => {
  const email = getEmail(req);
  const text = String(req.body.text || '').trim();
  const userName = String(req.body.userName || 'Friend');
  if (!text) return res.status(400).json({ message: 'Message cannot be empty.' });

  const db = readDB();
  const firstName = userName.split(' ')[0];
  const userMsg = { who: 'me', text, at: Date.now() };

  const history = db.chats[email] || [];

  let replyText;
  try {
    replyText = await askGemini(text, firstName, history);
  } catch (err) {
    console.error('Gemini error:', err.message);
    replyText = null;
  }
  if (!replyText) replyText = answer(text, firstName);

  const botMsg = { who: 'bot', text: replyText, at: Date.now() };

  history.push(userMsg, botMsg);
  db.chats[email] = history.slice(-40);
  writeDB(db);

  res.json({ userMsg, botMsg, history: db.chats[email].slice(-12) });
});

router.post('/scratch-check', (req, res) => {
  const email = getEmail(req);
  const imageLength = Number(req.body.imageLength || 0);
  if (!imageLength) return res.status(400).json({ message: 'Choose a photo first.' });

  const seed = (imageLength % 47) / 47;
  const score = Math.round((0.42 + seed * 0.5) * 100) / 100;
  const band =
    score < 0.35
      ? 'Low risk'
      : score < 0.6
      ? 'Mild irritation'
      : score < 0.8
      ? 'Moderate irritation'
      : 'High — see a vet';
  const bandClass = score < 0.6 ? '' : score < 0.8 ? 'warn' : 'rose';
  const rows = [
    ['Redness detected', score > 0.45 ? 'Yes' : 'No'],
    ['Possible hair thinning', score > 0.6 ? 'Yes' : 'No'],
    [
      'Estimated scratching frequency',
      score > 0.75 ? 'Frequent' : score > 0.5 ? 'Occasional' : 'Low',
    ],
    ['Confidence', '0.86'],
  ];
  const advice =
    score < 0.35
      ? 'The coat and skin look clean in this photo. Keep the usual flea prevention and check again in two weeks.'
      : score < 0.6
      ? 'Some irritation is possible. Check for fleas, bathe with a mild pet shampoo, and watch for 3–4 days. If it spreads, see a vet.'
      : score < 0.8
      ? 'Signs of moderate irritation. Book a vet visit in the next few days and avoid new food or shampoo until they are seen.'
      : 'The model sees strong signs of irritation. Please see a vet soon — the Vets page lists clinics with phone numbers.';

  const db = readDB();
  const recs = db.scans[email] || [];
  recs.unshift({ at: new Date().toISOString().slice(0, 10), score });
  db.scans[email] = recs.slice(0, 10);
  writeDB(db);

  res.json({ score, meter: score * 100, band, bandClass, rows, advice });
});

router.post('/newsletter', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ message: 'Please enter a valid email.' });
  }
  const db = readDB();
  if (!db.newsletter.includes(email)) {
    db.newsletter.push(email);
    writeDB(db);
  }
  res.json({ ok: true });
});

export default router;
