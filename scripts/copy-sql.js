import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceDirectory = path.join(projectRoot, 'database', 'queries');
const outputDirectory = path.join(projectRoot, 'dist', 'sql');

await fs.mkdir(outputDirectory, { recursive: true });
for (const name of await fs.readdir(sourceDirectory)) {
  if (!name.endsWith('.sql') && name !== 'README.md') continue;
  await fs.copyFile(path.join(sourceDirectory, name), path.join(outputDirectory, name));
}
