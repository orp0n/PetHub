-- Apply to a published listing.
INSERT INTO adoption_applications
  (listing_id, applicant_user_id, applicant_name, contact_phone,
   contact_address, message)
SELECT id, ?, ?, ?, ?, ?
FROM adoption_listings
WHERE id = ? AND listing_status = 'published';

-- Requests sent by a user.
SELECT a.*, p.name AS pet_name, l.shelter_name, publisher.email AS publisher_email
FROM adoption_applications a
JOIN adoption_listings l ON l.id = a.listing_id
JOIN pets p ON p.id = l.pet_id
JOIN users publisher ON publisher.id = l.publisher_user_id
WHERE a.applicant_user_id = ?
ORDER BY a.created_at DESC;

-- Requests received by a listing owner.
SELECT a.*, p.name AS pet_name, applicant.email AS applicant_email
FROM adoption_applications a
JOIN adoption_listings l ON l.id = a.listing_id
JOIN pets p ON p.id = l.pet_id
JOIN users applicant ON applicant.id = a.applicant_user_id
WHERE l.publisher_user_id = ?
ORDER BY a.created_at DESC;

-- Update status and append an audit event in the same transaction.
START TRANSACTION;
SELECT application_status
FROM adoption_applications
WHERE id = ?
FOR UPDATE;
UPDATE adoption_applications
SET application_status = ?, resolved_at = IF(? = 'pending', NULL, CURRENT_TIMESTAMP),
    updated_at = CURRENT_TIMESTAMP
WHERE id = ?;
INSERT INTO adoption_application_events
  (application_id, changed_by_user_id, previous_status, new_status, note)
VALUES (?, ?, ?, ?, ?);
COMMIT;
