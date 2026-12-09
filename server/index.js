// Entry point: Express (API + client React compilato) e Socket.IO sullo stesso server HTTP.
import './check-env.js'; // deve restare il primo import
import fs from 'node:fs';
import http from 'node:http';
import express from 'express';
import { Server } from 'socket.io';
import { config } from './config.js';
import { db } from './db.js';
import { apiRouter } from './routes/index.js';
import { attachGame } from './game/socket.js';

const app = express();
app.set('trust proxy', 1); // dietro un reverse proxy (HTTPS) l'app vede l'IP e il protocollo reali
app.use(express.json());

app.get('/health', (req, res) => {
  try {
    db.prepare('SELECT 1').get();
    res.json({ status: 'ok' });
  } catch {
    res.status(503).json({ status: 'db error' });
  }
});

app.use('/api', apiRouter);
app.use(express.static(config.clientDir));
if (!fs.existsSync(config.clientDir)) console.warn('[warn] Client non compilato: esegui "npm run build".');

const server = http.createServer(app);
const io = new Server(server);
attachGame(io);

server.listen(config.port, () => console.log(`DuoDIEF in ascolto su http://localhost:${config.port}`));

// Chiusura ordinata: chiude le connessioni e il DB, così SQLite non resta con transazioni a metà.
function shutdown(signal) {
  console.log(`${signal} ricevuto, chiusura in corso…`);
  io.close();
  server.close(() => {
    db.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000).unref(); // safety net
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
