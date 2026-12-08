// Promuove (o revoca) un account admin da terminale.
// Uso: node server/make-admin.js <username>            -> promuove
//      node server/make-admin.js <username> --revoke   -> riporta a utente normale
<<<<<<< HEAD
const db = require('./db');
=======
import { db } from './db.js';
>>>>>>> 6b9c8a9 (fine-tuning)

const [username, flag] = process.argv.slice(2);
if (!username) {
  console.error('Uso: node server/make-admin.js <username> [--revoke]');
  process.exit(1);
}

const role = flag === '--revoke' ? 'user' : 'admin';
<<<<<<< HEAD
const res = db.prepare('UPDATE users SET role = ? WHERE username = ? COLLATE NOCASE').run(role, username);
if (res.changes === 0) {
=======
const result = db.prepare('UPDATE users SET role = ? WHERE username = ? COLLATE NOCASE').run(role, username);
if (result.changes === 0) {
>>>>>>> 6b9c8a9 (fine-tuning)
  console.error(`Utente "${username}" non trovato.`);
  process.exit(1);
}
console.log(`${username} è ora ${role}.`);
