import { Router } from 'express';
import { asyncHandler, findUser, query, withTransaction } from '../data/store.js';
import { analyzeImages, toCocoaResult } from '../aiClient.js';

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
    a: `Scratching can come from fleas, a skin infection, an allergy or dry skin.\n1. Check for fleas and flea dirt near the tail base.\n2. Look for redness, scabs or bald patches.\n3. If it lasts more than a few days, or there is bleeding, see a vet — the Vets page lists clinics near you.\nYou can also run a photo through Scratch check for a quick 0–100 health score.`,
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

async function getConversation(email, create = false) {
  const user = email === 'guest' ? null : await findUser(email);
  const where = user ? 'user_id = ?' : 'guest_key = ?';
  const owner = user ? user.id : email || 'guest';
  let rows = await query(
    `SELECT id FROM ai_conversations WHERE ${where} AND conversation_status = 'open' LIMIT 1`,
    [owner]
  );
  if (!rows.length && create) {
    try {
      await query(
        'INSERT INTO ai_conversations (user_id, guest_key, provider) VALUES (?, ?, ?)',
        [user?.id || null, user ? null : owner, 'rule_based']
      );
    } catch (error) {
      if (error.code !== 'ER_DUP_ENTRY') throw error;
    }
    rows = await query(
      `SELECT id FROM ai_conversations WHERE ${where} AND conversation_status = 'open' LIMIT 1`,
      [owner]
    );
  }
  return rows[0]?.id || null;
}

async function readHistory(conversationId, limit = 12) {
  if (!conversationId) return [];
  const rows = await query(
    `SELECT speaker, message_text, created_at
     FROM ai_messages WHERE conversation_id = ?
     ORDER BY id DESC LIMIT ?`,
    [conversationId, limit]
  );
  return rows.reverse().map((row) => ({
    who: row.speaker === 'user' ? 'me' : 'bot',
    text: row.message_text,
    at: new Date(row.created_at).getTime(),
  }));
}

router.get('/chat', asyncHandler(async (req, res) => {
  const conversationId = await getConversation(getEmail(req));
  res.json({ history: await readHistory(conversationId) });
}));

router.delete('/chat', asyncHandler(async (req, res) => {
  const conversationId = await getConversation(getEmail(req));
  if (conversationId) {
    await query('DELETE FROM ai_messages WHERE conversation_id = ?', [conversationId]);
  }
  res.json({ ok: true });
}));

router.post('/chat', asyncHandler(async (req, res) => {
  const email = getEmail(req);
  const text = String(req.body.text || '').trim();
  const userName = String(req.body.userName || 'Friend');
  if (!text) return res.status(400).json({ message: 'Message cannot be empty.' });

  const conversationId = await getConversation(email, true);
  if (!conversationId) throw new Error('Could not create an AI conversation.');
  const firstName = userName.split(' ')[0];
  const history = await readHistory(conversationId, 8);
  let replyText;
  let provider = 'gemini';
  try {
    replyText = await askGemini(text, firstName, history);
  } catch (err) {
    console.error('Gemini error:', err.message);
    replyText = null;
  }
  if (!replyText) {
    provider = 'rule_based';
    replyText = answer(text, firstName);
  }

  const userMsg = { who: 'me', text, at: Date.now() };
  const botMsg = { who: 'bot', text: replyText, at: Date.now() };
  await withTransaction(async (connection) => {
    await connection.execute(
      `INSERT INTO ai_messages (conversation_id, speaker, message_text)
       VALUES (?, 'user', ?), (?, 'assistant', ?)`,
      [conversationId, text, conversationId, replyText]
    );
    await connection.execute(
      `UPDATE ai_conversations
       SET provider = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [provider, conversationId]
    );
  });
  res.json({ userMsg, botMsg, history: await readHistory(conversationId) });
}));

router.post('/scratch-check', asyncHandler(async (req, res) => {
  const email = getEmail(req);
  const image = String(req.body.image || '');
  if (!image) return res.status(400).json({ message: 'Choose a photo first.' });
  if (!/^data:image\/(?:jpeg|png|webp);base64,/.test(image)) {
    return res.status(400).json({ message: 'Choose a valid image file.' });
  }

  let ai;
  try {
    ai = await analyzeImages([image]);
  } catch (err) {
    console.error('AI service error:', err.message);
    return res.status(502).json({ message: 'The AI is unavailable right now. Please try again in a minute.' });
  }

  const user = email === 'guest' ? null : await findUser(email);
  await query('INSERT INTO scratch_checks (user_id, score) VALUES (?, ?)', [user?.id || null, ai.health_score / 100]);

  res.json(toCocoaResult(ai));
}));

router.post('/newsletter', asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ message: 'Please enter a valid email.' });
  }
  await query(
    `INSERT INTO newsletter_subscriptions (email, subscription_status)
     VALUES (?, 'active')
     ON DUPLICATE KEY UPDATE
       subscription_status = 'active',
       updated_at = CURRENT_TIMESTAMP`,
    [email]
  );
  res.json({ ok: true });
}));

export default router;
