// Validazione dei dati in ingresso.
import { OPTIONS_COUNT } from '../shared/constants.js';

/** Restituisce il messaggio di errore, oppure null se i dati sono validi. */
export function checkSignup({ username, email, password }) {
  if ([username, email, password].some(v => typeof v !== 'string')) return 'Dati non validi';
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) return 'Username: 3-20 caratteri (lettere, numeri, _)';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Email non valida';
  if (password.length < 6) return 'La password deve avere almeno 6 caratteri';
  return null;
}

export const isValidTopicName = name => name.length >= 2 && name.length <= 40;

/**
 * Domanda in creazione (tutti i campi) o in modifica (partial: solo quelli presenti).
 * Restituisce { error } oppure { value } con i nomi delle colonne del database.
 */
export function checkQuestion(body, { partial = false } = {}) {
  const value = {};
  if (!partial || body.text !== undefined) {
    const text = String(body.text ?? '').trim();
    if (!text) return { error: 'Il testo della domanda è obbligatorio' };
    value.text = text;
  }
  if (!partial || body.options !== undefined) {
    const options = Array.isArray(body.options) ? body.options.map(o => String(o).trim()) : null;
    if (!options || options.length !== OPTIONS_COUNT || options.some(o => !o)) {
      return { error: 'Servono esattamente 4 opzioni non vuote' };
    }
    value.options = JSON.stringify(options);
  }
  if (!partial || body.correctIndex !== undefined) {
    const index = Number(body.correctIndex);
    if (!Number.isInteger(index) || index < 0 || index >= OPTIONS_COUNT) {
      return { error: 'La risposta corretta deve essere 0-3' };
    }
    value.correct_index = index;
  }
  if (body.explanation !== undefined) value.explanation = String(body.explanation ?? '').trim() || null;
  if (body.active !== undefined) value.active = body.active ? 1 : 0;
  return { value };
}
