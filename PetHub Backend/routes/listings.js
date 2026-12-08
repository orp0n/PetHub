import { Router } from 'express';
import { asyncHandler, findUser, query, withTransaction } from '../data/store.js';
import { analyzeImages } from '../aiClient.js';

const router = Router();
const photoScoreJobs = new Map();

const searchSpecies = {
  dog: 'Dogs',
  dogs: 'Dogs',
  puppy: 'Dogs',
  puppies: 'Dogs',
  cat: 'Cats',
  cats: 'Cats',
  kitten: 'Cats',
  kittens: 'Cats',
  rabbit: 'Others',
  rabbits: 'Others',
  bunny: 'Others',
  bunnies: 'Others',
  bird: 'Others',
  birds: 'Others',
  fish: 'Others',
  other: 'Others',
  others: 'Others',
};
const allPetTerms = ['animal', 'animals', 'pet', 'pets'];

function mapListing(row, images = []) {
  let gradient = row.display_gradient;
  if (typeof gradient === 'string') {
    try {
      gradient = JSON.parse(gradient);
    } catch {
      gradient = null;
    }
  }
  const place = [row.area, row.city].filter(Boolean).join(', ');
  return {
    id: String(row.listing_id),
    petId: String(row.pet_id),
    name: row.name,
    species: row.species,
    breed: row.breed,
    age: row.approximate_age || '—',
    gender: row.sex === 'male' ? 'Male' : row.sex === 'female' ? 'Female' : 'Unknown',
    place,
    shelter: row.shelter_name || row.publisher_name,
    health: row.health_summary || 'Not specified',
    desc: row.description,
    g: gradient || ['#FFE2D2', '#F7B79C'],
    img: images[0] || null,
    images,
    photoScore: row.photo_score === null || row.photo_score === undefined
      ? null
      : Number(row.photo_score),
    owner: row.publisher_email,
    at: row.published_at
      ? new Date(row.published_at).toISOString().slice(0, 10)
      : new Date(row.created_at).toISOString().slice(0, 10),
  };
}

async function loadImages(rows) {
  if (!rows.length) return [];
  const petIds = rows.map((row) => row.pet_id);
  const placeholders = petIds.map(() => '?').join(', ');
  const imageRows = await query(
    `SELECT pet_id, image_data_url, storage_key
     FROM pet_images
     WHERE pet_id IN (${placeholders})
     ORDER BY display_order, id`,
    petIds
  );
  const byPet = new Map();
  for (const image of imageRows) {
    const list = byPet.get(String(image.pet_id)) || [];
    list.push(image.image_data_url || image.storage_key);
    byPet.set(String(image.pet_id), list);
  }
  return rows.map((row) => mapListing(row, byPet.get(String(row.pet_id)) || []));
}

const listingSelect = `
  SELECT l.id AS listing_id, l.pet_id, l.city, l.area, l.shelter_name,
         l.health_summary, l.description, l.display_gradient, l.published_at,
         l.created_at, l.photo_score, p.name, p.species, p.breed, p.sex, p.approximate_age,
         u.full_name AS publisher_name, u.email AS publisher_email
  FROM adoption_listings l
  JOIN pets p ON p.id = l.pet_id
  JOIN users u ON u.id = l.publisher_user_id`;

router.get('/', asyncHandler(async (req, res) => {
  const type = String(req.query.type || 'All');
  const search = String(req.query.q || '').trim();
  const normalizedSearch = search.toLowerCase();
  const location = String(req.query.loc || 'Anywhere in Bangladesh');
  const maxAge = String(req.query.maxAge || 'any');
  const gender = String(req.query.gender || 'Any');
  const conditions = ["l.listing_status = 'published'", "p.pet_status = 'active'"];
  const params = [];

  const typeFilter = searchSpecies[normalizedSearch] ||
    (allPetTerms.includes(normalizedSearch) ? 'All' : type);
  if (typeFilter !== 'All') {
    conditions.push('p.species = ?');
    params.push(typeFilter);
  }
  if (gender !== 'Any') {
    conditions.push('p.sex = ?');
    params.push(gender.toLowerCase() === 'male' ? 'male' : 'female');
  }
  if (location && location !== 'Anywhere in Bangladesh') {
    conditions.push("CONCAT_WS(' ', l.city, l.area) LIKE ?");
    params.push(`%${location}%`);
  }
  if (maxAge === 'young') conditions.push("p.approximate_age LIKE '%mo%'");
  if (maxAge === 'adult') conditions.push("(p.approximate_age IS NULL OR p.approximate_age NOT LIKE '%mo%')");
  if (search && !searchSpecies[normalizedSearch] && !allPetTerms.includes(normalizedSearch)) {
    conditions.push(
      "CONCAT_WS(' ', p.name, p.species, p.breed, l.shelter_name, l.city, l.area) LIKE ?"
    );
    params.push(`%${search}%`);
  }

  const rows = await query(
    `${listingSelect}
     WHERE ${conditions.join(' AND ')}
     ORDER BY l.published_at DESC, l.id DESC`,
    params
  );
  res.json({ listings: await loadImages(rows) });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) return res.status(404).json({ message: 'Pet not found' });
  const rows = await query(`${listingSelect} WHERE l.id = ? LIMIT 1`, [req.params.id]);
  if (!rows.length) return res.status(404).json({ message: 'Pet not found' });
  const [listing] = await loadImages(rows);
  const similarRows = await query(
    `${listingSelect}
     WHERE l.listing_status = 'published'
       AND p.pet_status = 'active'
       AND p.species = ?
       AND l.id <> ?
     ORDER BY l.published_at DESC, l.id DESC
     LIMIT 4`,
    [rows[0].species, req.params.id]
  );
  res.json({ listing, similar: await loadImages(similarRows) });
}));

router.post('/:id/photo-score', asyncHandler(async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) return res.status(404).json({ message: 'Pet not found' });

  const listings = await query(
    'SELECT pet_id, photo_score FROM adoption_listings WHERE id = ? LIMIT 1',
    [req.params.id]
  );
  if (!listings.length) return res.status(404).json({ message: 'Pet not found' });
  if (listings[0].photo_score !== null && listings[0].photo_score !== undefined) {
    return res.json({ photoScore: Number(listings[0].photo_score) });
  }

  const listingId = String(req.params.id);
  let scoreJob = photoScoreJobs.get(listingId);
  if (!scoreJob) {
    scoreJob = (async () => {
      const imageRows = await query(
        `SELECT image_data_url FROM pet_images
         WHERE pet_id = ? AND image_data_url IS NOT NULL
         ORDER BY display_order, id
         LIMIT 5`,
        [listings[0].pet_id]
      );
      const images = imageRows.map((row) => row.image_data_url);
      if (!images.length) {
        const error = new Error('This listing has no photos to assess.');
        error.status = 422;
        throw error;
      }

      let ai;
      try {
        ai = await analyzeImages(images);
      } catch (error) {
        console.error('Automatic photo health assessment failed:', error.message);
        const unavailable = new Error('Photo assessment is unavailable right now. Please try again or use Cocoa.');
        unavailable.status = 502;
        throw unavailable;
      }

      const photoScore = Number(ai.health_score);
      if (!Number.isFinite(photoScore) || photoScore < 0 || photoScore > 100) {
        console.error('Automatic photo health assessment returned an invalid score.');
        const invalidResult = new Error('Photo assessment returned an invalid result. Please try again or use Cocoa.');
        invalidResult.status = 502;
        throw invalidResult;
      }

      await query('UPDATE adoption_listings SET photo_score = ? WHERE id = ?', [
        photoScore,
        req.params.id,
      ]);
      return photoScore;
    })();
    photoScoreJobs.set(listingId, scoreJob);
  }

  try {
    res.json({ photoScore: await scoreJob });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ message: error.message });
    throw error;
  } finally {
    if (photoScoreJobs.get(listingId) === scoreJob) photoScoreJobs.delete(listingId);
  }
}));

router.post('/', asyncHandler(async (req, res) => {
  const { name, species, breed, age, gender, place, health, desc, g, img, images } = req.body;
  const ownerEmail = String(req.headers['x-user-email'] || req.body.owner || '')
    .trim()
    .toLowerCase();
  if (!name || String(name).trim().length < 2) {
    return res.status(400).json({ message: 'Give the pet a name.' });
  }
  if (!breed || !String(breed).trim()) {
    return res.status(400).json({ message: 'Add the breed (write "Local" if mixed).' });
  }
  if (!age || !String(age).trim()) {
    return res.status(400).json({ message: 'Add the age, for example "8 mo" or "2 yr".' });
  }
  if (!desc || String(desc).trim().length < 20) {
    return res.status(400).json({ message: 'Write at least a sentence about the pet.' });
  }
  if (images !== undefined && (!Array.isArray(images) || images.length > 5)) {
    return res.status(400).json({ message: 'A listing can include up to 5 photos.' });
  }
  const owner = await findUser(ownerEmail);
  if (!owner) return res.status(401).json({ message: 'Sign in before publishing a listing.' });

  const listingImages = Array.isArray(images) && images.length ? images.filter(Boolean) : img ? [img] : [];
  if (listingImages.some((photo) => typeof photo !== 'string' ||
      !/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(photo))) {
    return res.status(400).json({ message: 'Choose valid image files.' });
  }
  const placeParts = String(place || 'Dhaka').split(',').map((part) => part.trim()).filter(Boolean);
  const city = placeParts.pop() || 'Dhaka';
  const area = placeParts.join(', ') || null;
  const normalizedSpecies = ['Dogs', 'Cats', 'Others'].includes(species) ? species : 'Dogs';
  const sex = String(gender || '').toLowerCase() === 'male'
    ? 'male'
    : String(gender || '').toLowerCase() === 'female'
      ? 'female'
      : 'unknown';

  const listingId = await withTransaction(async (connection) => {
    const [petResult] = await connection.execute(
      `INSERT INTO pets (owner_user_id, name, species, breed, sex, approximate_age)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [owner.id, String(name).trim(), normalizedSpecies, String(breed).trim(), sex, String(age).trim()]
    );
    const [listingResult] = await connection.execute(
      `INSERT INTO adoption_listings
         (pet_id, publisher_user_id, city, area, shelter_name, health_summary,
          description, display_gradient, listing_status, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published', CURRENT_TIMESTAMP)`,
      [
        petResult.insertId,
        owner.id,
        city,
        area,
        owner.name,
        health && String(health).trim() ? String(health).trim() : 'Not specified',
        String(desc).trim(),
        JSON.stringify(Array.isArray(g) ? g : ['#FFE2D2', '#F7B79C']),
      ]
    );

    for (const [index, image] of listingImages.entries()) {
      const mimeType = image.slice(5, image.indexOf(';'));
      await connection.execute(
        `INSERT INTO pet_images (pet_id, image_data_url, mime_type, byte_size, display_order)
         VALUES (?, ?, ?, ?, ?)`,
        [petResult.insertId, image, mimeType, Buffer.byteLength(image), index]
      );
    }
    return listingResult.insertId;
  });

  const rows = await query(`${listingSelect} WHERE l.id = ?`, [listingId]);
  const [listing] = await loadImages(rows);
  res.status(201).json({ listing });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) return res.status(404).json({ message: 'Listing not found' });
  const user = await findUser(req.headers['x-user-email']);
  if (!user) return res.status(401).json({ message: 'Sign in to remove a listing.' });
  const result = await query(
    `UPDATE adoption_listings
     SET listing_status = 'withdrawn', updated_at = CURRENT_TIMESTAMP
     WHERE id = ?
       AND (publisher_user_id = ? OR ? = 'Admin')`,
    [req.params.id, user.id, user.role]
  );
  if (!result.affectedRows) return res.status(404).json({ message: 'Listing not found' });
  res.json({ ok: true });
}));

export default router;
