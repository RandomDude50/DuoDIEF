// Importa domande da un file JSON nel database. Idempotente: le domande già presenti
// (stesso topic e stesso testo) vengono saltate, quindi lo script si può rilanciare.
// Formato di ogni voce: { topic, text, options (4 stringhe), correctIndex (0-3), explanation }
// Uso: npm run import -- data/domande-demo.json
import fs from 'node:fs';
import { OPTIONS_COUNT } from '../shared/constants.js';
import { db } from './db.js';

const file = process.argv[2];
if (!file) {
  console.error('Uso: npm run import -- <file.json>');
  process.exit(1);
}

const items = JSON.parse(fs.readFileSync(file, 'utf8'));
const findTopic = db.prepare('SELECT id FROM topics WHERE name = ?');
const insertTopic = db.prepare('INSERT INTO topics (name) VALUES (?)');
const hasQuestion = db.prepare('SELECT 1 FROM questions WHERE topic_id = ? AND text = ?');
const insertQuestion = db.prepare(
  'INSERT INTO questions (topic_id, text, options, correct_index, explanation) VALUES (?,?,?,?,?)'
);

const isValid = it => it.topic && it.text
  && Array.isArray(it.options) && it.options.length === OPTIONS_COUNT
  && it.options.every(o => typeof o === 'string' && o.trim())
  && Number.isInteger(it.correctIndex) && it.correctIndex >= 0 && it.correctIndex < OPTIONS_COUNT;

let added = 0;
let skipped = 0;
db.transaction(() => {
  items.forEach((item, i) => {
    if (!isValid(item)) throw new Error(`Voce ${i + 1} non valida: ${String(item.text).slice(0, 60)}`);

    const topicId = (findTopic.get(item.topic) || { id: insertTopic.run(item.topic).lastInsertRowid }).id;
    if (hasQuestion.get(topicId, item.text)) {
      skipped++;
      return;
    }
    insertQuestion.run(topicId, item.text, JSON.stringify(item.options), item.correctIndex, item.explanation ?? null);
    added++;
  });
})();

console.log(`Importate ${added} domande, saltate ${skipped} già presenti.`);
