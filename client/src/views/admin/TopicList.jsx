import { useState } from 'react';
import { cx } from '../../lib/format.js';

export default function TopicList({ topics, selectedId, onOpen, onRename, onDelete, onRestore, onCreate }) {
  const [newName, setNewName] = useState('');

  const create = async () => {
    const name = newName.trim();
    if (name && await onCreate(name)) setNewName('');
  };

  return (
    <section className="stack-sm">
      <h3 className="subtitle">Topic</h3>
      <div className="stack-xs">
        {topics.map(topic => (
          <div key={topic.id} className={cx('topic', topic.id === selectedId && 'topic--selected', !topic.active && 'faded')}>
            <button className="topic__open" onClick={() => onOpen(topic.id)}>
              <div className="row__title">
                {topic.name}{!topic.active && <> <span className="deleted-tag">(eliminato)</span></>}
              </div>
              <div className="row__meta">{topic.activeQuestions} attive / {topic.questions} totali</div>
            </button>
            <button className="icon-btn" title="Rinomina" onClick={() => onRename(topic)}>✎</button>
            {topic.active
              ? <button className="icon-btn icon-btn--danger" title="Elimina (soft)" onClick={() => onDelete(topic)}>🗑</button>
              : <button className="icon-btn icon-btn--restore" title="Ripristina" onClick={() => onRestore(topic)}>↺</button>}
          </div>
        ))}
      </div>
      <div className="admin__new-topic">
        <input className="field" placeholder="Nuovo topic" value={newName} onChange={e => setNewName(e.target.value)} />
        <button className="btn btn--primary admin__add" onClick={create}>+</button>
      </div>
    </section>
  );
}
