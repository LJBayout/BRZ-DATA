import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import regulationsRouter from './routes/regulations.js';
import { connect as connectCache, isAvailable as cacheAvailable } from './lib/cache.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/braz';

app.use(cors());
app.use(express.json());
// Relax CSP so browser/extensions don't block API responses or embedded content
app.use((req, res, next) => {
  res.setHeader('Content-Security-Policy', "default-src * 'unsafe-inline' 'unsafe-eval' data: blob:;");
  next();
});

app.get('/health', (req, res) => {
  res.json({ ok: true, mongo: mongoose.connection.readyState === 1, redis: cacheAvailable() });
});
app.use('/regulations', regulationsRouter);

const clientDist = path.join(__dirname, 'client', 'dist');
if (!fs.existsSync(clientDist)) {
  console.warn('WARN: client/dist not found – build the React app (npm run build in client/) or use public/ fallback');
}
app.use(express.static(clientDist));
app.use(express.static('public'));

// SPA fallback: serve React index.html for non-API routes
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/regulations') || req.path.startsWith('/health')) return next();
  res.sendFile(path.join(clientDist, 'index.html'), (err) => {
    if (err) res.sendFile(path.join(__dirname, 'public', 'index.html'), (e) => (e ? next() : null));
  });
});

async function start() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('MongoDB connected');
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  }

  await connectCache();

  app.listen(PORT, () => {
    console.log(`Express listening on http://localhost:${PORT}`);
    console.log('  GET /regulations?page=1&limit=20&authority=Federal');
    console.log('  GET /regulations/stats');
    console.log('  GET /regulations/:id');
  });
}

start();
