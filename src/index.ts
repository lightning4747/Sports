import express from 'express';
import { eq } from 'drizzle-orm';
import { db, pool } from './db/db';
import { demoUsers } from './db/schema';

const app = express();
const PORT = 8000;

app.use(express.json());

// CRUD Example Routes
app.post('/users', async (req, res) => {
  try {
    const [newUser] = await db
      .insert(demoUsers)
      .values(req.body)
      .returning();
    res.json(newUser);
  } catch (error) {
    res.status(400).json({ error: String(error) });
  }
});

app.get('/users', async (req, res) => {
  try {
    const users = await db.select().from(demoUsers);
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

app.put('/users/:id', async (req, res) => {
  try {
    const [updatedUser] = await db
      .update(demoUsers)
      .set(req.body)
      .where(eq(demoUsers.id, parseInt(req.params.id)))
      .returning();
    res.json(updatedUser);
  } catch (error) {
    res.status(400).json({ error: String(error) });
  }
});

app.delete('/users/:id', async (req, res) => {
  try {
    await db.delete(demoUsers).where(eq(demoUsers.id, parseInt(req.params.id)));
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: String(error) });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

process.on('SIGINT', async () => {
  console.log('\nClosing database pool...');
  await pool.end();
  process.exit(0);
});
