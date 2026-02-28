/**
 * Streams lexml_urns.json array as NDJSON (one JSON object per line) to stdout.
 * Pipe into mongoimport for fast NoSQL import. No Node inserts — mongoimport does it.
 *
 * Usage:
 *   node scripts/stream-to-jsonl.js | docker exec -i braz-mongo mongoimport --db=braz --collection=regulations --drop
 * Or (if mongoimport is installed locally):
 *   node scripts/stream-to-jsonl.js | mongoimport --uri=mongodb://localhost:27017/braz --collection=regulations --drop
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const StreamArray = require('stream-json/streamers/StreamArray');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const jsonPath = path.resolve(__dirname, '../lexml_urns.json');

if (!fs.existsSync(jsonPath)) {
  console.error('File not found:', jsonPath);
  process.exit(1);
}

const pipeline = fs.createReadStream(jsonPath).pipe(StreamArray.withParser());

pipeline.on('data', ({ value }) => {
  const doc = {
    id: value.id,
    urn: value.urn,
    title: value.title ?? '',
    authority: value.authority ?? '',
    type: value.type ?? '',
    status: value.status ?? '',
    ementa: value.ementa ?? '',
  };
  process.stdout.write(JSON.stringify(doc) + '\n');
});

pipeline.on('error', (err) => {
  if (err.code !== 'EPIPE') console.error(err);
  process.exit(err.code === 'EPIPE' ? 0 : 1);
});
process.stdout.on('error', (err) => {
  if (err.code === 'EPIPE') process.exit(0);
});
