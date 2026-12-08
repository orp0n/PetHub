import { Router } from 'express';
import { asyncHandler, findUser, query, withTransaction } from '../data/store.js';

const router = Router();

function requestEmail(req) {
  return String(req.query.email || req.body.email || req.headers['x-user-email'] || '')
    .trim()
    .toLowerCase();
}

function formatSqlDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

router.get('/', asyncHandler(async (req, res) => {
  const user = await findUser(requestEmail(req));
  if (!user) return res.json({ pets: [] });
  const rows = await query(
    `SELECT p.id, p.name, p.species, p.breed, p.approximate_age,
            hr.recorded_on AS vaccination_date, hr.due_on AS vaccination_due
     FROM pets p
     LEFT JOIN (
       SELECT pet_id, MAX(id) AS record_id
       FROM health_records
       WHERE record_type = 'vaccination'
       GROUP BY pet_id
     ) latest_vax ON latest_vax.pet_id = p.id
     LEFT JOIN health_records hr ON hr.id = latest_vax.record_id
     WHERE p.owner_user_id = ? AND p.pet_status = 'active'
     ORDER BY p.created_at DESC, hr.recorded_on DESC`,
    [user.id]
  );
  const pets = rows.map((row) => {
    const due = row.vaccination_due ? new Date(row.vaccination_due) : null;
    return {
      id: String(row.id),
      name: row.name,
      species: row.species,
      breed: row.breed,
      age: row.approximate_age || '—',
      vax: row.vaccination_date ? String(row.vaccination_date).slice(0, 10) : '',
      due: due ? Math.ceil((due - new Date()) / 86400000) : undefined,
    };
  });
  res.json({ pets });
}));

router.post('/', asyncHandler(async (req, res) => {
  const user = await findUser(requestEmail(req));
  if (!user) return res.status(401).json({ message: 'Sign in to add a pet.' });
  const { name, species = 'Dog', breed = 'Mixed', age = '—', vax = '' } = req.body;
  if (!name || String(name).trim().length < 2) {
    return res.status(400).json({ message: "Enter your pet's name." });
  }
  const vaxDate = vax ? new Date(`${vax}T00:00:00`) : null;
  if (vax && Number.isNaN(vaxDate.getTime())) {
    return res.status(400).json({ message: 'Enter a valid vaccination date.' });
  }
  const dueDate = vaxDate ? new Date(vaxDate) : null;
  if (dueDate) dueDate.setFullYear(dueDate.getFullYear() + 1);
  const petId = await withTransaction(async (connection) => {
    const [result] = await connection.execute(
      `INSERT INTO pets (owner_user_id, name, species, breed, approximate_age)
       VALUES (?, ?, ?, ?, ?)`,
      [user.id, String(name).trim(), String(species), String(breed || 'Mixed').trim(), String(age || '—').trim()]
    );
    if (vaxDate) {
      await connection.execute(
        `INSERT INTO health_records
           (pet_id, record_type, title, recorded_on, due_on)
         VALUES (?, 'vaccination', 'Vaccination', ?, ?)`,
        [result.insertId, formatSqlDate(vaxDate), formatSqlDate(dueDate)]
      );
    }
    return result.insertId;
  });
  const pet = {
    id: String(petId),
    name: String(name).trim(),
    species,
    breed: String(breed || 'Mixed').trim() || 'Mixed',
    age: String(age || '—').trim() || '—',
    vax,
    due: dueDate ? Math.ceil((dueDate - new Date()) / 86400000) : undefined,
  };
  const petsRows = await query(
    `SELECT p.id, p.name, p.species, p.breed, p.approximate_age,
            hr.recorded_on AS vaccination_date, hr.due_on AS vaccination_due
     FROM pets p
     LEFT JOIN (
       SELECT pet_id, MAX(id) AS record_id
       FROM health_records
       WHERE record_type = 'vaccination'
       GROUP BY pet_id
     ) latest_vax ON latest_vax.pet_id = p.id
     LEFT JOIN health_records hr ON hr.id = latest_vax.record_id
     WHERE p.owner_user_id = ? AND p.pet_status = 'active'
     ORDER BY p.created_at DESC, hr.recorded_on DESC`,
    [user.id]
  );
  const pets = petsRows.map((row) => ({
    id: String(row.id),
    name: row.name,
    species: row.species,
    breed: row.breed,
    age: row.approximate_age || '—',
    vax: row.vaccination_date ? String(row.vaccination_date).slice(0, 10) : '',
    due: row.vaccination_due
      ? Math.ceil((new Date(row.vaccination_due) - new Date()) / 86400000)
      : undefined,
  }));
  res.status(201).json({ pet, pets });
}));

export default router;
