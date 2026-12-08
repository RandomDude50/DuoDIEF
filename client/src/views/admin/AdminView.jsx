import TopicList from './TopicList.jsx';
import QuestionList from './QuestionList.jsx';
import QuestionForm from './QuestionForm.jsx';
import { useQuizAdmin } from './useQuizAdmin.js';
import { cx } from '../../lib/format.js';

export default function AdminView({ visit, onBack }) {
  const admin = useQuizAdmin(visit);
  const { selectedId, title, editor, message } = admin;
  const panelOpen = title !== null;

  return (
    <main className="card sheet stack-lg">
      <div className="page-head page-head--flush">
        <h2 className="title title--large">⚙ Gestione quiz</h2>
        <button className="btn btn--ghost btn--small" onClick={onBack}>← Indietro</button>
      </div>
      <div className="admin__columns">
        <TopicList
          topics={admin.topics}
          selectedId={selectedId}
          onOpen={admin.openTopic}
          onCreate={admin.createTopic}
          onRename={admin.renameTopic}
          onDelete={admin.deleteTopic}
          onRestore={admin.restoreTopic}
        />
        <section className="stack-sm">
          <div className="admin__questions-head">
            <h3 className="subtitle">{title ?? 'Seleziona un topic'}</h3>
            {panelOpen && <button className="btn btn--primary btn--small" onClick={() => admin.openEditor()}>+ Domanda</button>}
          </div>
          <div className="stack-xs">
            {panelOpen && (
              <QuestionList
                questions={admin.questions}
                onEdit={admin.openEditor}
                onDelete={admin.deleteQuestion}
                onRestore={admin.restoreQuestion}
              />
            )}
          </div>
          {editor && <QuestionForm key={editor.id} question={editor.question} onSave={admin.saveQuestion} onCancel={admin.closeEditor} />}
          <p className={cx('message', message.ok ? 'positive' : 'negative')}>{message.text}</p>
        </section>
      </div>
    </main>
  );
}
