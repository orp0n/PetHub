import { query, withTransaction } from './db.js';

export { query, withTransaction };

export function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

export async function findUser(email, connection = null) {
  if (!email) return null;
  const run = connection
    ? (sql, params) => connection.execute(sql, params).then(([rows]) => rows)
    : query;
  const rows = await run(
    `SELECT u.id, u.full_name AS name, u.email, u.phone, u.address,
            u.avatar_data_url AS avatar, u.password_hash, u.account_status,
            r.name AS role
     FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE u.email = ?
     LIMIT 1`,
    [String(email).trim().toLowerCase()]
  );
  return rows[0] || null;
}

export async function addNotification(recipientUserId, title, body, type = 'system', connection = null) {
  const run = connection
    ? (sql, params) => connection.execute(sql, params)
    : (sql, params) => query(sql, params);
  await run(
    `INSERT INTO notifications (recipient_user_id, notification_type, title, body)
     VALUES (?, ?, ?, ?)`,
    [recipientUserId, type, title, body]
  );
}

export async function getOrCreateCart(email, connection = null) {
  const user = email === 'guest' ? null : await findUser(email, connection);
  const run = connection
    ? (sql, params) => connection.execute(sql, params).then(([result]) => result)
    : query;
  const result = user
    ? await run(
        `INSERT INTO carts (user_id, guest_key) VALUES (?, NULL)
         ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`,
        [user.id]
      )
    : await run(
        `INSERT INTO carts (user_id, guest_key) VALUES (NULL, ?)
         ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`,
        [email || 'guest']
      );
  return { cartId: result.insertId, userId: user?.id || null };
}

export async function getCartItems(cartId, connection = null) {
  const run = connection
    ? (sql, params) => connection.execute(sql, params).then(([rows]) => rows)
    : query;
  const rows = await run(
    `SELECT ci.product_id, ci.quantity, p.name, p.price, p.accent_colors,
            p.stock_quantity, b.name AS brand
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     JOIN product_brands b ON b.id = p.brand_id
     WHERE ci.cart_id = ?
     ORDER BY ci.id`,
    [cartId]
  );
  return rows.map((row) => {
    let colors = row.accent_colors;
    if (typeof colors === 'string') {
      try {
        colors = JSON.parse(colors);
      } catch {
        colors = null;
      }
    }
    return {
      id: String(row.product_id),
      name: row.name,
      price: Number(row.price),
      qty: Number(row.quantity),
      g: colors || ['#FFE2D2', '#F7B79C'],
      brand: row.brand,
      stock: Number(row.stock_quantity),
    };
  });
}

export function money(amount) {
  return 'BDT ' + Number(amount).toLocaleString('en-US');
}
