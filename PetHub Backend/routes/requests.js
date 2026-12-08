import { Router } from 'express';
import { addNotification, asyncHandler, findUser, query, withTransaction } from '../data/store.js';

const router = Router();

function mapRequest(row) {
  return {
    id: String(row.id),
    listingId: String(row.listing_id),
    petName: row.pet_name,
    shelter: row.shelter_name || row.publisher_name,
    owner: row.publisher_email,
    from: row.applicant_email,
    fromName: row.applicant_name,
    phone: row.contact_phone,
    address: row.contact_address,
    msg: row.message || '',
    status: row.application_status,
    at: new Date(row.created_at).toISOString().slice(0, 10),
  };
}

const requestSelect = `
  SELECT a.id, a.listing_id, a.applicant_name, a.contact_phone, a.contact_address,
         a.message, a.application_status, a.created_at, p.name AS pet_name,
         l.shelter_name, publisher.full_name AS publisher_name,
         publisher.email AS publisher_email, applicant.email AS applicant_email
  FROM adoption_applications a
  JOIN adoption_listings l ON l.id = a.listing_id
  JOIN pets p ON p.id = l.pet_id
  JOIN users publisher ON publisher.id = l.publisher_user_id
  JOIN users applicant ON applicant.id = a.applicant_user_id`;

router.get('/', asyncHandler(async (req, res) => {
  const email = String(req.query.email || req.headers['x-user-email'] || '').trim().toLowerCase();
  const user = await findUser(email);
  if (!user) return res.json({ sent: [], incoming: [], all: [] });
  const [sentRows, incomingRows] = await Promise.all([
    query(
      `${requestSelect}
       WHERE a.applicant_user_id = ? AND a.application_status <> 'withdrawn'
       ORDER BY a.created_at DESC`,
      [user.id]
    ),
    query(
      `${requestSelect}
       WHERE l.publisher_user_id = ? AND a.application_status <> 'withdrawn'
       ORDER BY a.created_at DESC`,
      [user.id]
    ),
  ]);
  const sent = sentRows.map(mapRequest);
  const incoming = incomingRows.map(mapRequest);
  res.json({ sent, incoming, all: [...sent, ...incoming] });
}));

router.post('/', asyncHandler(async (req, res) => {
  const { listingId, fromName, phone, address, msg } = req.body;
  const applicantEmail = String(req.headers['x-user-email'] || req.body.from || '')
    .trim()
    .toLowerCase();
  if (!fromName || String(fromName).trim().length < 2) {
    return res.status(400).json({ message: 'Enter your name.' });
  }
  if (!address || String(address).trim().length < 6) {
    return res.status(400).json({ message: 'Enter your address.' });
  }
  if (!/^01[3-9]\d{8}$/.test(String(phone || '').trim())) {
    return res.status(400).json({ message: 'Enter a valid mobile number (01XXXXXXXXX).' });
  }
  if (!/^\d+$/.test(String(listingId || ''))) {
    return res.status(400).json({ message: 'Choose a valid pet listing.' });
  }
  const applicant = await findUser(applicantEmail);
  if (!applicant) return res.status(401).json({ message: 'Sign in to send an adoption request.' });

  const requestId = await withTransaction(async (connection) => {
    const [listings] = await connection.execute(
      `SELECT l.id, l.publisher_user_id, l.shelter_name, p.name AS pet_name
       FROM adoption_listings l
       JOIN pets p ON p.id = l.pet_id
       WHERE l.id = ? AND l.listing_status = 'published'
       FOR UPDATE`,
      [listingId]
    );
    if (!listings.length) return null;
    const listing = listings[0];
    if (Number(listing.publisher_user_id) === Number(applicant.id)) return 'own-listing';
    const [inserted] = await connection.execute(
      `INSERT INTO adoption_applications
         (listing_id, applicant_user_id, applicant_name, contact_phone,
          contact_address, message)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        listing.id,
        applicant.id,
        String(fromName).trim(),
        String(phone).trim(),
        String(address).trim(),
        String(msg || '').trim(),
      ]
    );
    await addNotification(
      applicant.id,
      'Adoption request sent',
      `Your request for ${listing.pet_name} is with ${listing.shelter_name || 'the owner'}.`,
      'adoption',
      connection
    );
    await addNotification(
      listing.publisher_user_id,
      'New adoption request',
      `${String(fromName).trim()} sent a request for ${listing.pet_name}.`,
      'adoption',
      connection
    );
    return inserted.insertId;
  });
  if (requestId === null) return res.status(404).json({ message: 'Pet not found' });
  if (requestId === 'own-listing') {
    return res.status(400).json({ message: 'You cannot request your own listing.' });
  }

  const rows = await query(`${requestSelect} WHERE a.id = ?`, [requestId]);
  res.status(201).json({ request: mapRequest(rows[0]) });
}));

router.patch('/:id', asyncHandler(async (req, res) => {
  const user = await findUser(req.headers['x-user-email']);
  if (!user) return res.status(401).json({ message: 'Sign in to update this request.' });
  const status = String(req.body.status || '');
  if (!['pending', 'approved', 'rejected', 'withdrawn'].includes(status)) {
    return res.status(400).json({ message: 'Choose a valid request status.' });
  }
  const changed = await withTransaction(async (connection) => {
    const [rows] = await connection.execute(
      `SELECT a.id, a.application_status, a.applicant_user_id, a.applicant_name,
              l.publisher_user_id, p.name AS pet_name
       FROM adoption_applications a
       JOIN adoption_listings l ON l.id = a.listing_id
       JOIN pets p ON p.id = l.pet_id
       WHERE a.id = ?
       FOR UPDATE`,
      [req.params.id]
    );
    if (!rows.length) return null;
    const row = rows[0];
    const isPublisher = Number(row.publisher_user_id) === Number(user.id);
    const isApplicant = Number(row.applicant_user_id) === Number(user.id);
    if (!isPublisher && !(isApplicant && status === 'withdrawn')) return 'forbidden';
    if (row.application_status === 'withdrawn' || row.application_status === 'approved' ||
        row.application_status === 'rejected') return 'resolved';

    await connection.execute(
      `UPDATE adoption_applications
       SET application_status = ?,
           resolved_at = IF(? = 'pending', NULL, CURRENT_TIMESTAMP),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [status, status, row.id]
    );
    await connection.execute(
      `INSERT INTO adoption_application_events
         (application_id, changed_by_user_id, previous_status, new_status)
       VALUES (?, ?, ?, ?)`,
      [row.id, user.id, row.application_status, status]
    );
    const recipientId = isPublisher ? row.applicant_user_id : row.publisher_user_id;
    await addNotification(
      recipientId,
      `Request ${status}`,
      `${row.applicant_name}'s request for ${row.pet_name} was ${status}.`,
      'adoption',
      connection
    );
    return row.id;
  });
  if (changed === null) return res.status(404).json({ message: 'Request not found' });
  if (changed === 'forbidden') return res.status(403).json({ message: 'You cannot update this request.' });
  if (changed === 'resolved') return res.status(409).json({ message: 'This request is already resolved.' });
  const rows = await query(`${requestSelect} WHERE a.id = ?`, [changed]);
  res.json({ request: mapRequest(rows[0]) });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const user = await findUser(req.headers['x-user-email']);
  if (!user) return res.status(401).json({ message: 'Sign in to cancel this request.' });
  const result = await query(
    `UPDATE adoption_applications
     SET application_status = 'withdrawn',
         resolved_at = CURRENT_TIMESTAMP,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ? AND applicant_user_id = ?
       AND application_status = 'pending'`,
    [req.params.id, user.id]
  );
  if (!result.affectedRows) return res.status(404).json({ message: 'Request not found' });
  res.json({ ok: true });
}));

export default router;
