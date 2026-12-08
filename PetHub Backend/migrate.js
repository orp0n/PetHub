import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { closePool, runMigrations } from './data/db.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try {
  process.loadEnvFile(path.join(projectRoot, '.env'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

try {
  await runMigrations();
  console.log(`PetHub database migrations are up to date (${process.env.MYSQL_DATABASE}).`);
} catch (error) {
  console.error('Database migration failed:', error.message);
  process.exitCode = 1;
} finally {
  await closePool();
}
