// Gestione quiz, riservata agli admin. La cancellazione è sempre "soft" (active = 0):
// le partite storiche continuano a referenziare topic e domande.
import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireAdmin } from '../auth.js';
import { checkQuestion, isValidTopicName } from '../validation.js';

export const adminRouter = Router();
adminRouter.use(requireAuth, requireAdmin);

// UPDATE dinamico a partire dai campi già validati. Restituisce il numero di righe modificate.
// `table` e le chiavi di `fields` vengono solo da questo codice, mai dal client.
function updateRow(table, id, fields) {
  const keys = Object.keys(fields);
  if (!keys.length) return 0;
  return db.prepare(`UPDATE ${table} SET ${keys.map(k => `${k} = ?`).join(', ')} WHERE id = ?`)
    .run(...keys.map(k => fields[k]), id).changes;
}

function sendUpdate(res, table, id, fields, notFound) {
  if (!updateRow(table, id, fields)) return res.status(404).json({ error: notFound });
  res.json({ ok: true });
}

// Errore { status, error } se il nome non è utilizzabile, altrimenti null.
function topicNameProblem(name, ownId = null) {
  if (!isValidTopicName(name)) return { status: 400, error: 'Nome: 2-40 caratteri' };
  const duplicate = db.prepare('SELECT 1 FROM topics WHERE name = ? AND id IS NOT ?').get(name, ownId);
  return duplicate ? { status: 409, error: 'Topic già esistente' } : null;
}

// ---------- Topic ----------
adminRouter.get('/topics', (req, res) => {
  res.json(db.prepare(
    `SELECT t.id, t.name, t.active,
            COUNT(q.id) AS questions,
            COALESCE(SUM(q.active), 0) AS activeQuestions
     FROM topics t LEFT JOIN questions q ON q.topic_id = t.id
     GROUP BY t.id ORDER BY t.name`
  ).all());
});

adminRouter.post('/topics', (req, res) => {
  const name = String(req.body?.name ?? '').trim();
  const problem = topicNameProblem(name);
  if (problem) return res.status(problem.status).json({ error: problem.error });
  const { lastInsertRowid } = db.prepare('INSERT INTO topics (name) VALUES (?)').run(name);
  res.status(201).json({ id: lastInsertRowid, name, active: 1 });
});

adminRouter.patch('/topics/:id', (req, res) => {
  const fields = {};
  if (req.body?.name !== undefined) {
    const name = String(req.body.name).trim();
    const problem = topicNameProblem(name, Number(req.params.id));
    if (problem) return res.status(problem.status).json({ error: problem.error });
    fields.name = name;
  }
  if (req.body?.active !== undefined) fields.active = req.body.active ? 1 : 0;
  sendUpdate(res, 'topics', req.params.id, fields, 'Topic non trovato');
});

adminRouter.delete('/topics/:id', (req, res) => {
  sendUpdate(res, 'topics', req.params.id, { active: 0 }, 'Topic non trovato');
});

// ---------- Domande ----------
adminRouter.get('/topics/:id/questions', (req, res) => {
  const rows = db.prepare(
    'SELECT id, text, options, correct_index AS correctIndex, explanation, active FROM questions WHERE topic_id = ? ORDER BY id'
  ).all(req.params.id);
  res.json(rows.map(r => ({ ...r, options: JSON.parse(r.options) })));
});

adminRouter.post('/questions', (req, res) => {
  const { error, value } = checkQuestion(req.body || {});
  if (error) return res.status(400).json({ error });
  const topic = db.prepare('SELECT id FROM topics WHERE id = ?').get(Number(req.body.topicId));
  if (!topic) return res.status(400).json({ error: 'Topic non valido' });
  const { lastInsertRowid } = db.prepare(
    'INSERT INTO questions (topic_id, text, options, correct_index, explanation, active) VALUES (?,?,?,?,?,1)'
  ).run(topic.id, value.text, value.options, value.correct_index, value.explanation ?? null);
  res.status(201).json({ id: lastInsertRowid });
});

adminRouter.patch('/questions/:id', (req, res) => {
  const { error, value } = checkQuestion(req.body || {}, { partial: true });
  if (error) return res.status(400).json({ error });
  sendUpdate(res, 'questions', req.params.id, value, 'Domanda non trovata');
});

adminRouter.delete('/questions/:id', (req, res) => {
  sendUpdate(res, 'questions', req.params.id, { active: 0 }, 'Domanda non trovata');
});
