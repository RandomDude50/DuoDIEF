// Creazione (question = null) o modifica di una domanda.
import { useState } from 'react';
import { OPTION_LETTERS } from '../../../../shared/constants.js';

export default function QuestionForm({ question, onSave, onCancel }) {
  const [text, setText] = useState(question?.text || '');
  const [options, setOptions] = useState(() => OPTION_LETTERS.map((_, i) => question?.options[i] || ''));
  const [correctIndex, setCorrectIndex] = useState(question?.correctIndex ?? 0);
  const [explanation, setExplanation] = useState(question?.explanation || '');
  const [error, setError] = useState('');

  const setOption = (index, value) => setOptions(options.map((o, i) => (i === index ? value : o)));

  async function handleSubmit(event) {
    event.preventDefault();
    try {
      await onSave({
        text: text.trim(),
        options: options.map(o => o.trim()),
        correctIndex: Number(correctIndex),
        explanation: explanation.trim()
      });
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className="question-form stack-xs" onSubmit={handleSubmit}>
      <textarea className="field" rows={2} placeholder="Testo della domanda" required autoFocus value={text} onChange={e => setText(e.target.value)} />
      <div className="question-form__options">
        {OPTION_LETTERS.map((letter, i) => (
          <input key={letter} className="field" placeholder={`Opzione ${letter}`} required value={options[i]} onChange={e => setOption(i, e.target.value)} />
        ))}
      </div>
      <select className="field" value={correctIndex} onChange={e => setCorrectIndex(e.target.value)}>
        {OPTION_LETTERS.map((letter, i) => <option key={letter} value={i}>Risposta corretta: {letter}</option>)}
      </select>
      <textarea className="field" rows={2} placeholder="Spiegazione (opzionale)" value={explanation} onChange={e => setExplanation(e.target.value)} />
      <p className="error">{error}</p>
      <div className="question-form__buttons">
        <button type="button" className="btn btn--ghost question-form__cancel" onClick={onCancel}>Annulla</button>
        <button className="btn btn--primary question-form__save">Salva</button>
      </div>
    </form>
  );
}
