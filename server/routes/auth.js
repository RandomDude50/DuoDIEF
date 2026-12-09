// Registrazione e login.
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db.js';
import { signToken, publicUser } from '../auth.js';
import { checkSignup } from '../validation.js';

export const authRouter = Router();

const sendSession = (res, user) => res.json({ token: signToken(user), user: publicUser(user) });

authRouter.post('/signup', (req, res) => {
  const { username = '', email = '', password = '' } = req.body || {};
  const error = checkSignup({ username, email, password });
  if (error) return res.status(400).json({ error });

  const exists = db.prepare('SELECT 1 FROM users WHERE username = ? OR email = ?').get(username, email);
  if (exists) return res.status(409).json({ error: 'Username o email già in uso' });

  const { lastInsertRowid } = db.prepare('INSERT INTO users (username, email, password_hash) VALUES (?,?,?)')
    .run(username, email, bcrypt.hashSync(password, 10));
  sendSession(res, db.prepare('SELECT * FROM users WHERE id = ?').get(lastInsertRowid));
});

authRouter.post('/login', (req, res) => {
  const { identifier = '', password = '' } = req.body || {};
  if (typeof identifier !== 'string' || typeof password !== 'string') {
    return res.status(401).json({ error: 'Credenziali errate' });
  }
  const user = db.prepare('SELECT * FROM users WHERE username = ? OR email = ?').get(identifier, identifier);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Credenziali errate' });
  }
  sendSession(res, user);
});
