// Stato e azioni della gestione quiz: la vista si limita a mostrarli.
import { useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api.js';

export function useQuizAdmin(visit) {
  const [topics, setTopics] = useState([]);
  const [selectedId, setSelectedId] = useState(null); // topic evidenziato nell'elenco
  const [title, setTitle] = useState(null);           // titolo del pannello domande (null = mai aperto)
  const [questions, setQuestions] = useState([]);
  const [editor, setEditor] = useState(null); // null = form chiuso, { id, question } = aperto
  const [message, setMessage] = useState({ text: '', ok: false });
  const editorCount = useRef(0);

  const notify = (text, ok = true) => setMessage({ text, ok });

  /** Esegue un'azione mostrando l'eventuale errore. Restituisce true se riesce. */
  const run = async action => {
    try {
      await action();
      return true;
    } catch (err) {
      notify(err.message, false);
      return false;
    }
  };

  const loadTopics = async () => setTopics(await api('/admin/topics'));

  const openTopic = async id => {
    setSelectedId(id);
    setEditor(null);
    const list = await api('/admin/topics');
    setTitle(list.find(t => t.id === id)?.name ?? 'Topic');
    setQuestions(await api(`/admin/topics/${id}/questions`));
    setTopics(list);
  };

  const reload = id => (id ? openTopic(id) : loadTopics());

  // Ricarica i dati ogni volta che si entra nella pagina
  useEffect(() => {
    run(() => reload(selectedId));
  }, [visit]); // eslint-disable-line react-hooks/exhaustive-deps

  const patchTopic = (topic, body, done) => run(async () => {
    await api(`/admin/topics/${topic.id}`, { method: 'PATCH', body });
    notify(done);
    await loadTopics();
  });

  const patchQuestion = (question, options, done) => run(async () => {
    await api(`/admin/questions/${question.id}`, options);
    notify(done);
    await openTopic(selectedId);
  });

  return {
    topics,
    selectedId,
    title,
    questions,
    editor,
    message,

    openTopic: id => run(() => openTopic(id)),

    createTopic: name => run(async () => {
      const topic = await api('/admin/topics', { method: 'POST', body: { name } });
      notify('Topic creato');
      await openTopic(topic.id);
    }),

    renameTopic: topic => {
      const name = window.prompt('Nuovo nome del topic:', topic.name);
      if (name) patchTopic(topic, { name }, 'Topic rinominato');
    },

    restoreTopic: topic => patchTopic(topic, { active: true }, 'Topic ripristinato'),

    deleteTopic: topic => {
      if (!window.confirm('Eliminare il topic? Le partite passate restano visibili, ma non sarà più giocabile.')) return;
      run(async () => {
        await api(`/admin/topics/${topic.id}`, { method: 'DELETE' });
        notify('Topic eliminato');
        if (topic.id !== selectedId) return reload(selectedId);
        // Era quello aperto: si chiude anche il pannello delle domande
        setSelectedId(null);
        setTitle(null);
        setQuestions([]);
        setEditor(null);
        await loadTopics();
      });
    },

    deleteQuestion: question => {
      if (!window.confirm('Eliminare la domanda? Resta nello storico delle partite passate.')) return;
      patchQuestion(question, { method: 'DELETE' }, 'Domanda eliminata');
    },

    restoreQuestion: question => patchQuestion(question, { method: 'PATCH', body: { active: true } }, 'Domanda ripristinata'),

    openEditor: (question = null) => setEditor({ id: ++editorCount.current, question }),
    closeEditor: () => setEditor(null),

    // Gli errori di salvataggio risalgono al form, che li mostra accanto ai campi
    saveQuestion: async body => {
      if (!selectedId) return;
      const { question } = editor;
      if (question) await api(`/admin/questions/${question.id}`, { method: 'PATCH', body });
      else await api('/admin/questions', { method: 'POST', body: { ...body, topicId: selectedId } });
      setEditor(null);
      notify(question ? 'Domanda aggiornata' : 'Domanda creata');
      await openTopic(selectedId);
    }
  };
}
