// Promuove (o revoca) un account admin da terminale.
// Uso: npm run admin -- <username>            -> promuove
//      npm run admin -- <username> --revoke   -> riporta a utente normale
import { db } from './db.js';

const [username, flag] = process.argv.slice(2);
if (!username) {
  console.error('Uso: npm run admin -- <username> [--revoke]');
  process.exit(1);
}

const role = flag === '--revoke' ? 'user' : 'admin';
const result = db.prepare('UPDATE users SET role = ? WHERE username = ? COLLATE NOCASE').run(role, username);
if (result.changes === 0) {
  console.error(`Utente "${username}" non trovato.`);
  process.exit(1);
}
console.log(`${username} è ora ${role}.`);
