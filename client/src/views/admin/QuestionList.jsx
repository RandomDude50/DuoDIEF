import { OPTION_LETTERS } from '../../../../shared/constants.js';
import { cx } from '../../lib/format.js';

export default function QuestionList({ questions, onEdit, onDelete, onRestore }) {
  if (questions.length === 0) return <p className="muted text-sm">Nessuna domanda in questo topic.</p>;

  return questions.map(q => (
    <div key={q.id} className={cx('question', !q.active && 'faded')}>
      <div className="question__text">
        {q.text}{!q.active && <> <span className="deleted-tag">(eliminata)</span></>}
      </div>
      <div className="question__options">
        {q.options.map((o, i) => `${i === q.correctIndex ? '✔ ' : ''}${OPTION_LETTERS[i]}. ${o}`).join(' · ')}
      </div>
      <div className="question__actions">
        {q.active ? (
          <>
            <button className="link" onClick={() => onEdit(q)}>Modifica</button>
            <button className="link link--danger" onClick={() => onDelete(q)}>Elimina</button>
          </>
        ) : (
          <button className="link link--restore" onClick={() => onRestore(q)}>Ripristina</button>
        )}
      </div>
    </div>
  ));
}
