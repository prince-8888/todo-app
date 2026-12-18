import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { initDb } from './src/db.js';
import authRoutes from './src/routes/auth.js';
import todoRoutes from './src/routes/todos.js';

if (!process.env.JWT_SECRET) {
  console.warn('[warn] JWT_SECRET is not set. Using an insecure development secret.');
  process.env.JWT_SECRET = 'dev-only-insecure-secret';
}

const app = express();
const PORT = Number(process.env.PORT || 5000);

const origins = (process.env.CORS_ORIGIN || '*').split(',').map((s) => s.trim());
app.use(cors({ origin: origins.includes('*') ? true : origins }));
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/todos', todoRoutes);

app.use('/api', (_req, res) => res.status(404).json({ message: 'Not found' }));

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server' });
});

initDb()
  .then(() => app.listen(PORT, '0.0.0.0', () => console.log(`[api] Listening on port ${PORT}`)))
  .catch((err) => {
    console.error('[db] Could not initialise the database:', err.message);
    process.exit(1);
  });
