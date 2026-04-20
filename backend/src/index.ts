import AgentAPI from "apminsight"
AgentAPI.config();

import dotenv from 'dotenv';
dotenv.config();
import http from 'http'
import express from 'express';
import { db, pool } from './db/db.js';
import { matchRouter } from './routes/matches.js';
import { attachSocket } from './ws/server.js';
import { securityMiddleWare } from './arcjet.js';
import { commentaryRouter } from './routes/commentary.js';

const app = express();
const PORT = Number(process.env.PORT) || 8000;
const HOST = process.env.HOST || '0.0.0.0';
const server = http.createServer(app);

app.use(express.json());
app.use(securityMiddleWare());

app.get('/', (req,res)=> {
  res.send("Server is running");
})


app.use('/matches', matchRouter);
app.use('/matches/:id/commentary', commentaryRouter);

const { broadCastMatchCreated, broadcastCommentary } = attachSocket(server);
app.locals.broadCastMatchCreated = broadCastMatchCreated;
app.locals.broadcastCommentary = broadcastCommentary;


server.listen(PORT, HOST, () => {
  const baseUrl = HOST === '0.0.0.0' ? `http://localhost:${PORT}` : `http://${HOST}:${PORT}`
  console.log(`Server running on http://localhost:${PORT}`);

  console.log(`Websocket is running on ${baseUrl.replace('http', 'ws')}/ws`)
});

process.on('SIGINT', async () => {
  console.log('\nClosing database pool...');
  await pool.end();
  process.exit(0);
});
