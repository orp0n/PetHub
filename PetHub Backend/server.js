import cors from 'cors';
import express from 'express';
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
import { readDB } from './data/store.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Ensure db.json is initialized on boot
readDB();

app.use(
  cors({
    origin: [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:4173',
      'http://127.0.0.1:4173',
    ],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-user-email'],
    credentials: true,
  })
);

app.use(express.json({ limit: '5mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'pethub-backend' });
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

app.listen(PORT, () => {
  console.log(`PetHub Express backend running at http://localhost:${PORT}`);
});
