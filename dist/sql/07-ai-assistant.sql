-- Fetch recent messages for a conversation.
SELECT speaker, message_text, created_at
FROM ai_messages
WHERE conversation_id = ?
ORDER BY id DESC
LIMIT 40;

-- Add one user/assistant exchange.
INSERT INTO ai_messages (conversation_id, speaker, message_text)
VALUES (?, 'user', ?), (?, 'assistant', ?);

-- Save the scratch-check score only; image data is not persisted.
INSERT INTO scratch_checks (user_id, pet_id, score)
VALUES (?, ?, ?);

-- View recent checks for an account.
SELECT id, pet_id, score, created_at
FROM scratch_checks
WHERE user_id = ?
ORDER BY created_at DESC
LIMIT 10;
