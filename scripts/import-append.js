/**
 * Importa lexml_urns.json em modo APPEND: faz upsert por id.
 * Não apaga a collection — insere os que faltam e atualiza os que já existem (só campos básicos).
 * Assim você completa até ~17M sem perder o que já tem (ex.: urnKind, referencias).
 *
 * Uso: node scripts/import-append.js
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const StreamArray = require('stream-json/streamers/StreamArray');

import Regulation from '../models/Regulation.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const jsonPath = path.resolve(__dirname, '../lexml_urns.json');
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/braz';
const BATCH_SIZE = 3000;

async function main() {
  if (!fs.existsSync(jsonPath)) {
    console.error('Arquivo não encontrado:', jsonPath);
    process.exit(1);
  }

  await mongoose.connect(MONGODB_URI);
  console.log('MongoDB conectado. Modo: APPEND (upsert por id). Não apaga a collection.\n');

  let processed = 0;
  let batch = [];
  const pipeline = fs.createReadStream(jsonPath).pipe(StreamArray.withParser());

  pipeline.on('data', ({ value }) => {
    batch.push({
      updateOne: {
        filter: { id: value.id },
        update: {
          $set: {
            id: value.id,
            urn: value.urn,
            title: value.title ?? '',
            authority: value.authority ?? '',
            type: value.type ?? '',
            status: value.status ?? '',
            ementa: value.ementa ?? '',
          },
        },
        upsert: true,
      },
    });

    if (batch.length >= BATCH_SIZE) {
      pipeline.pause();
      Regulation.bulkWrite(batch)
        .then((result) => {
          processed += batch.length;
          const inserted = result.upsertedCount ?? 0;
          const updated = result.modifiedCount ?? 0;
          console.log(`Processados ${processed.toLocaleString('pt-BR')} (novos: ${inserted}, atualizados: ${updated})`);
          batch = [];
          pipeline.resume();
        })
        .catch((err) => {
          console.error(err);
          pipeline.destroy();
        });
    }
  });

  pipeline.on('end', async () => {
    if (batch.length > 0) {
      await Regulation.bulkWrite(batch);
      processed += batch.length;
    }
    const total = await Regulation.countDocuments();
    console.log('\nConcluído. Total processado:', processed.toLocaleString('pt-BR'));
    console.log('Total na collection:', total.toLocaleString('pt-BR'));
    await mongoose.disconnect();
    process.exit(0);
  });

  pipeline.on('error', (err) => {
    console.error('Erro no stream:', err);
    mongoose.disconnect().then(() => process.exit(1));
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
