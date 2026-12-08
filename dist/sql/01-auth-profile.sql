-- Registration; the application must hash the password before inserting.
INSERT INTO users (role_id, full_name, email, phone, password_hash)
SELECT id, ?, ?, NULLIF(?, ''), ?
FROM roles
WHERE name = 'Customer';

-- Login lookup; verify password_hash in the application.
SELECT u.id, u.full_name, u.email, u.phone, u.address, u.avatar_data_url,
       u.password_hash, u.account_status, r.name AS role
FROM users u
JOIN roles r ON r.id = u.role_id
WHERE u.email = ? OR u.phone = ?
LIMIT 1;

-- Profile update.
UPDATE users
SET full_name = ?, email = ?, phone = NULLIF(?, ''), address = ?,
    avatar_data_url = ?, updated_at = CURRENT_TIMESTAMP
WHERE id = ?;

-- Password change after verifying the current password.
UPDATE users
SET password_hash = ?, updated_at = CURRENT_TIMESTAMP
WHERE id = ? AND account_status = 'active';
