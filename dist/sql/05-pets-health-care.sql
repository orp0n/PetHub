-- List owned pets and latest vaccination entry.
SELECT p.id, p.name, p.species, p.breed, p.approximate_age,
       hr.recorded_on, hr.due_on
FROM pets p
LEFT JOIN (
  SELECT pet_id, MAX(id) AS record_id
  FROM health_records
  WHERE record_type = 'vaccination'
  GROUP BY pet_id
) latest ON latest.pet_id = p.id
LEFT JOIN health_records hr ON hr.id = latest.record_id
WHERE p.owner_user_id = ? AND p.pet_status = 'active'
ORDER BY p.created_at DESC;

-- Add pet health history.
INSERT INTO health_records
  (pet_id, record_type, title, recorded_on, due_on, notes)
SELECT id, ?, ?, ?, ?, ?
FROM pets
WHERE id = ? AND owner_user_id = ?;

-- Queue reminder.
INSERT INTO care_reminders (pet_id, health_record_id, reminder_at)
SELECT pet_id, id, ?
FROM health_records
WHERE id = ?;

-- Pending reminder queue.
SELECT cr.id, cr.pet_id, p.name, hr.title, cr.reminder_at
FROM care_reminders cr
JOIN pets p ON p.id = cr.pet_id
LEFT JOIN health_records hr ON hr.id = cr.health_record_id
WHERE cr.reminder_status = 'pending' AND cr.reminder_at <= CURRENT_TIMESTAMP
ORDER BY cr.reminder_at;
