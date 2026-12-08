import cors from 'cors';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import adminRouter from './routes/admin.js';
import authRouter from './routes/auth.js';
import careRouter from './routes/care.js';
import cartRouter from './routes/cart.js';
import favoritesRouter from './routes/favorites.js';
import listingsRouter from './routes/listings.js';
import myPetsRouter from './routes/mypets.js';
import notificationsRouter from './routes/notifications.js';
import ordersRouter from './routes/orders.js';
import productsRouter from './routes/products.js';
import requestsRouter from './routes/requests.js';
import vetsRouter from './routes/vets.js';
import { closePool, runMigrations } from './data/db.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try {
  process.loadEnvFile(path.join(projectRoot, '.env'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const app = express();
const configuredApiUrl = process.env.VITE_API_URL;
let configuredApiPort;
try {
  const apiUrl = new URL(configuredApiUrl);
  if (['localhost', '127.0.0.1'].includes(apiUrl.hostname) && apiUrl.port) {
    configuredApiPort = Number(apiUrl.port);
  }
} catch {
  // Use the default backend port when no local API URL is configured.
}
const PORT = process.env.PORT || configuredApiPort || 5000;

try {
  await runMigrations();
} catch (error) {
  await closePool();
  throw error;
}

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);

      try {
        const url = new URL(origin);
        const localHost = ['localhost', '127.0.0.1'].includes(url.hostname);
        const localDevPort = Number(url.port) >= 4173 && Number(url.port) <= 5199;
        return callback(null, localHost && localDevPort);
      } catch {
        return callback(null, false);
      }
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-user-email'],
    credentials: true,
  })
);

app.use(express.json({ limit: '5mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'pethub-backend', database: 'mysql' });
});

app.use('/api/auth', authRouter);
app.use('/api/listings', listingsRouter);
app.use('/api/favorites', favoritesRouter);
app.use('/api/requests', requestsRouter);
app.use('/api/products', productsRouter);
app.use('/api/cart', cartRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/vets', vetsRouter);
app.use('/api/mypets', myPetsRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/care', careRouter);
app.use('/api/admin', adminRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: 'Internal server error' });
});

const server = app.listen(PORT, () => {
  console.log(`PetHub storage: MySQL database "${process.env.MYSQL_DATABASE}"`);
  console.log(`PetHub Express backend running at http://localhost:${PORT}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
  });
}
