-- Subscribe or reactivate.
INSERT INTO newsletter_subscriptions (email, subscription_status)
VALUES (?, 'active')
ON DUPLICATE KEY UPDATE
  subscription_status = 'active',
  updated_at = CURRENT_TIMESTAMP;

-- Unsubscribe.
UPDATE newsletter_subscriptions
SET subscription_status = 'unsubscribed', updated_at = CURRENT_TIMESTAMP
WHERE email = ?;
