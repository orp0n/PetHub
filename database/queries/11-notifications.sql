-- User inbox includes system-wide announcements.
SELECT id, notification_type, title, body, read_at, created_at
FROM notifications
WHERE recipient_user_id = ? OR recipient_user_id IS NULL
ORDER BY created_at DESC
LIMIT 100;

-- Mark inbox read.
UPDATE notifications
SET read_at = CURRENT_TIMESTAMP
WHERE read_at IS NULL
  AND (recipient_user_id = ? OR recipient_user_id IS NULL);
