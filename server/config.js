// Configurazione letta dall'ambiente (vedi README).
import path from 'node:path';

const ROOT_DIR = path.join(import.meta.dirname, '..');

export const config = {
  port: process.env.PORT || 3000,
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me',
  dbPath: process.env.DB_PATH || path.join(ROOT_DIR, 'quiz.db'),
  revealMs: Number(process.env.REVEAL_MS) || 4500,
  schemaPath: path.join(ROOT_DIR, 'schema.sql'),
  clientDir: path.join(ROOT_DIR, 'client', 'dist')
};
