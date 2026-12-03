import { Router } from 'express';
import { addNotification, readDB, writeDB } from '../data/store.js';

const router = Router();

router.get('/', (req, res) => {
  const email = String(req.query.email || req.headers['x-user-email'] || '').trim().toLowerCase();
  const db = readDB();
  const sent = email ? db.requests.filter((r) => r.from === email) : [];
  const incoming = email ? db.requests.filter((r) => r.owner === email) : [];
  res.json({ sent, incoming, all: db.requests });
});

router.post('/', (req, res) => {
  const { listingId, petName, shelter, owner, from, fromName, phone, address, msg } = req.body;
  if (!fromName || String(fromName).trim().length < 2) {
    return res.status(400).json({ message: 'Enter your name.' });
  }
  if (!address || String(address).trim().length < 6) {
    return res.status(400).json({ message: 'Enter your address.' });
  }
  if (!/^01[3-9]\d{8}$/.test(String(phone || '').trim())) {
    return res.status(400).json({ message: 'Enter a valid mobile number (01XXXXXXXXX).' });
  }

  const db = readDB();
  const reqObj = {
    id: 'r' + Date.now(),
    listingId,
    petName,
    shelter,
    owner,
    from: String(from || '').toLowerCase(),
    fromName: String(fromName).trim(),
    phone: String(phone).trim(),
    address: String(address).trim(),
    msg: String(msg || '').trim(),
    status: 'pending',
    at: new Date().toISOString().slice(0, 10),
  };
  db.requests.unshift(reqObj);
  addNotification(
    db,
    'Adoption request sent',
    `Your request for ${petName} is with ${shelter}.`,
    'adoption'
  );
  writeDB(db);
  res.status(201).json({ request: reqObj });
});

router.patch('/:id', (req, res) => {
  const { status } = req.body;
  const db = readDB();
  const r = db.requests.find((x) => x.id === req.params.id);
  if (!r) return res.status(404).json({ message: 'Request not found' });
  r.status = status;
  addNotification(
    db,
    `Request ${status}`,
    `${r.fromName}'s request for ${r.petName} was ${status}.`,
    'adoption'
  );
  writeDB(db);
  res.json({ request: r });
});

router.delete('/:id', (req, res) => {
  const db = readDB();
  db.requests = db.requests.filter((r) => r.id !== req.params.id);
  writeDB(db);
  res.json({ ok: true });
});

export default router;
