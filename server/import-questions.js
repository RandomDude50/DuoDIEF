// Importa domande da un file JSON nel database. Idempotente: le domande già presenti
// (stesso topic e stesso testo) vengono saltate, quindi lo script si può rilanciare.
// Formato di ogni voce: { topic, text, options (4 stringhe), correctIndex (0-3), explanation }
// Uso: npm run import -- data/domande-demo.json
const fs = require('fs');
const db = require('./db');

const file = process.argv[2];
if (!file) {
  console.error('Uso: npm run import -- <file.json>');
  process.exit(1);
}

const items = JSON.parse(fs.readFileSync(file, 'utf8'));
const getTopic = db.prepare('SELECT id FROM topics WHERE name = ?');
const insTopic = db.prepare('INSERT INTO topics (name) VALUES (?)');
const hasQ = db.prepare('SELECT 1 FROM questions WHERE topic_id = ? AND text = ?');
const insQ = db.prepare(
  'INSERT INTO questions (topic_id, text, options, correct_index, explanation) VALUES (?,?,?,?,?)'
);

let added = 0;
let skipped = 0;
db.transaction(() => {
  items.forEach((it, i) => {
    const valid = it.topic && it.text && Array.isArray(it.options) && it.options.length === 4
      && it.options.every(o => typeof o === 'string' && o.trim())
      && Number.isInteger(it.correctIndex) && it.correctIndex >= 0 && it.correctIndex <= 3;
    if (!valid) throw new Error(`Voce ${i + 1} non valida: ${String(it.text).slice(0, 60)}`);

    const topicId = (getTopic.get(it.topic) || { id: insTopic.run(it.topic).lastInsertRowid }).id;
    if (hasQ.get(topicId, it.text)) {
      skipped++;
      return;
    }
    insQ.run(topicId, it.text, JSON.stringify(it.options), it.correctIndex, it.explanation ?? null);
    added++;
  });
})();

console.log(`Importate ${added} domande, saltate ${skipped} già presenti.`);
