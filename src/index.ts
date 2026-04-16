import express from 'express';
import { db, pool } from './db/db.js';
import { matchRouter } from './routes/matches.js';

const app = express();
const PORT = 8000;

app.use(express.json());

app.use('/matches', matchRouter);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

process.on('SIGINT', async () => {
  console.log('\nClosing database pool...');
  await pool.end();
  process.exit(0);
});
