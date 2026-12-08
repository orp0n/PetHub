import mysql from 'mysql2/promise';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

let pool = null;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..', '..');
const migrationsDirectory = path.join(projectRoot, 'database', 'migrations');

function getConfig() {
  const database = process.env.MYSQL_DATABASE;
  if (!database || !/^[a-zA-Z0-9_]+$/.test(database)) {
    throw new Error('Set MYSQL_DATABASE to a valid XAMPP database name in .env');
  }

  return {
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    dateStrings: ['DATE'],
  };
}

function getPool() {
  if (!pool) throw new Error('MySQL is not initialized. Run the database migrations first.');
  return pool;
}

export async function query(text, params = []) {
  const [result] = await getPool().execute(text, params);
  return result;
}

export async function withTransaction(callback) {
  const connection = await getPool().getConnection();
  let started = false;
  try {
    await connection.beginTransaction();
    started = true;
    const result = await callback(connection);
    await connection.commit();
    started = false;
    return result;
  } catch (error) {
    if (started) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

function splitSqlStatements(sql) {
  return sql
    .replace(/^\s*--.*$/gm, '')
    .split(';')
    .map((statement) => statement.trim())
    .filter(Boolean);
}

async function applySqlFile(connection, filePath) {
  const sql = await fs.readFile(filePath, 'utf8');
  for (const statement of splitSqlStatements(sql)) {
    await connection.query(statement);
  }
}

export async function runMigrations() {
  const config = getConfig();
  const setup = await mysql.createConnection({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
  });

  try {
    await setup.query(
      `CREATE DATABASE IF NOT EXISTS \`${config.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } finally {
    await setup.end();
  }

  pool = mysql.createPool(config);
  await query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version VARCHAR(191) NOT NULL PRIMARY KEY,
      applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const baseline = '000_normalized_schema';
  const [baselineRows] = await getPool().execute(
    'SELECT version FROM schema_migrations WHERE version = ?',
    [baseline]
  );
  if (!baselineRows.length) {
    const schemaFile = path.join(projectRoot, 'database', 'schema.sql');
    await applySqlFile(getPool(), schemaFile);
    await query('INSERT IGNORE INTO schema_migrations (version) VALUES (?)', [baseline]);
  }

  const files = (await fs.readdir(migrationsDirectory))
    .filter((name) => /^\d+_.+\.sql$/.test(name))
    .sort();
  for (const file of files) {
    const [rows] = await getPool().execute(
      'SELECT version FROM schema_migrations WHERE version = ?',
      [file]
    );
    if (rows.length) continue;

    if (file === '002_add_listing_photo_score.sql') {
      const [columns] = await getPool().execute(
        `SELECT 1 FROM information_schema.columns
         WHERE table_schema = DATABASE()
           AND table_name = 'adoption_listings'
           AND column_name = 'photo_score'
         LIMIT 1`
      );
      if (!columns.length) {
        await applySqlFile(getPool(), path.join(migrationsDirectory, file));
      }
    } else {
      await applySqlFile(getPool(), path.join(migrationsDirectory, file));
    }
    await query('INSERT INTO schema_migrations (version) VALUES (?)', [file]);
  }
}

export async function closePool() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
