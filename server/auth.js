// Token JWT e middleware di autorizzazione (condivisi tra REST e Socket.IO).
import jwt from 'jsonwebtoken';
import { config } from './config.js';
import { db } from './db.js';

export const signToken = user => jwt.sign({ id: user.id }, config.jwtSecret, { expiresIn: '7d' });

export function verifyToken(token) {
  try {
    const { id } = jwt.verify(token, config.jwtSecret);
    // Il ruolo viene riletto a ogni richiesta: una revoca ha effetto subito.
    return db.prepare('SELECT id, username, email, elo, role, created_at FROM users WHERE id = ?').get(id) || null;
  } catch {
    return null;
  }
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const user = verifyToken(header.startsWith('Bearer ') ? header.slice(7) : '');
  if (!user) return res.status(401).json({ error: 'Non autenticato' });
  req.user = user;
  next();
}

export function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Riservato agli admin' });
  next();
}

// Campi dell'utente che possono uscire dal server (mai la password)
export const publicUser = u => ({
  id: u.id, username: u.username, email: u.email, elo: u.elo, role: u.role, createdAt: u.created_at
});
