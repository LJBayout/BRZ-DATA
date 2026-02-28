/**
 * Print document count in MongoDB (regulations collection).
 * Usage: node scripts/check-count.js
 * Or: MONGODB_URI=mongodb://mongo:27017/braz node scripts/check-count.js (in Docker)
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import Regulation from '../models/Regulation.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/braz';

async function run() {
  await mongoose.connect(MONGODB_URI);
  const total = await Regulation.countDocuments();
  console.log('Total regulations in MongoDB:', total.toLocaleString());
  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
