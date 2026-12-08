import { Router } from 'express';
import { asyncHandler, query } from '../data/store.js';

const router = Router();

async function loadClinic(clinicId) {
  const [clinicRows, serviceRows, veterinarianRows] = await Promise.all([
    query(
      `SELECT id, name AS name, city, area AS area, address, phone, opening_hours,
              consultation_fee, average_rating, review_count, is_open
       FROM clinics WHERE id = ? AND is_active = TRUE`,
      [clinicId]
    ),
    query('SELECT service_name FROM clinic_services WHERE clinic_id = ? ORDER BY service_name', [clinicId]),
    query('SELECT * FROM veterinarians WHERE clinic_id = ? ORDER BY full_name', [clinicId]),
  ]);
  if (!clinicRows.length) return null;
  const clinic = clinicRows[0];
  return {
    id: String(clinic.id),
    name: clinic.name,
    city: clinic.city,
    area: clinic.area || '',
    address: clinic.address || '',
    phone: clinic.phone || '',
    hours: clinic.opening_hours || '',
    fee: clinic.consultation_fee === null ? null : Number(clinic.consultation_fee),
    rating: Number(clinic.average_rating),
    reviews: Number(clinic.review_count),
    open: Boolean(clinic.is_open),
    dist: '',
    services: serviceRows.map((row) => row.service_name),
    doctors: veterinarianRows.map((vet) => ({
      n: vet.full_name,
      s: vet.specialty || '',
      exp: vet.years_experience ? `${vet.years_experience} years` : '',
      fee: vet.consultation_fee === null ? null : Number(vet.consultation_fee),
    })),
  };
}

router.get('/', asyncHandler(async (req, res) => {
  const city = String(req.query.city || 'All');
  const search = String(req.query.q || '').trim();
  const openOnly = String(req.query.openOnly || 'false') === 'true';
  const conditions = ['c.is_active = TRUE'];
  const params = [];
  if (city !== 'All') {
    conditions.push('c.city = ?');
    params.push(city);
  }
  if (openOnly) conditions.push('c.is_open = TRUE');
  if (search) {
    conditions.push(`(
      CONCAT_WS(' ', c.name, c.area, c.city) LIKE ?
      OR EXISTS (
        SELECT 1 FROM clinic_services cs
        WHERE cs.clinic_id = c.id AND cs.service_name LIKE ?
      )
    )`);
    params.push(`%${search}%`, `%${search}%`);
  }
  const clinics = await query(
    `SELECT c.id FROM clinics c WHERE ${conditions.join(' AND ')} ORDER BY c.city, c.name`,
    params
  );
  const vets = await Promise.all(clinics.map((clinic) => loadClinic(clinic.id)));
  res.json({ vets });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) return res.status(404).json({ message: 'Clinic not found' });
  const vet = await loadClinic(req.params.id);
  if (!vet) return res.status(404).json({ message: 'Clinic not found' });
  res.json({ vet });
}));

export default router;
