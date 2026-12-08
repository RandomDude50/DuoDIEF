// Profilo, creazione/ingresso lobby e storico partite.
import { useState } from 'react';
import { EVENTS, QUESTION_COUNT, TIME_LIMIT, ROOM_CODE_LENGTH } from '../../../shared/constants.js';
import { sfx } from '../lib/sounds.js';
import { cx } from '../lib/format.js';

function Profile({ me }) {
  const { user, rank, stats } = me;
  const tiles = [
    ['ELO', user.elo, 'gold'],
    ['Partite', stats.played, 'stat__value--plain'],
    ['Vittorie', stats.wins, 'positive'],
    ['Sconfitte', stats.losses, 'negative'],
    ['Accuratezza', Math.round(stats.accuracy * 100) + '%', 'accent']
  ];
  return (
    <section className="card panel">
      <div className="panel__head">
        <h2 className="title">Il tuo profilo</h2>
        <span className="badge badge--rank">#{rank} in classifica</span>
      </div>
      <div className="stats">
        {tiles.map(([label, value, tone]) => (
          <div key={label} className="stat">
            <span className="stat__label">{label}</span>
            <span className={cx('stat__value', tone)}>{value}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function CreateRoom({ topics, emit }) {
  const [topicId, setTopicId] = useState(topics[0]?.id ?? '');
  const [nQuestions, setNQuestions] = useState(QUESTION_COUNT.default);
  const [timeLimit, setTimeLimit] = useState(TIME_LIMIT.default);
  const [error, setError] = useState('');

  // A ogni ricarica dei topic si torna al primo (le altre scelte restano)
  const [loadedTopics, setLoadedTopics] = useState(topics);
  if (topics !== loadedTopics) {
    setLoadedTopics(topics);
    setTopicId(topics[0]?.id ?? '');
  }

  const create = () => {
    sfx.click();
    setError('');
    emit(EVENTS.ROOM_CREATE, { topicId, nQuestions, timeLimit }, reply => reply.error && setError(reply.error));
  };

  return (
    <section className="card panel stack-sm">
      <h2 className="title">Crea una sfida</h2>
      <label className="label" htmlFor="topic">Topic</label>
      <select id="topic" className="field" value={topicId} onChange={e => setTopicId(e.target.value)}>
        {topics.map(t => <option key={t.id} value={t.id}>{t.name} ({t.questions})</option>)}
      </select>
      <div className="two-columns">
        <div>
          <label className="label label--spaced" htmlFor="n-questions">Domande</label>
          <select id="n-questions" className="field" value={nQuestions} onChange={e => setNQuestions(e.target.value)}>
            {QUESTION_COUNT.choices.map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        <div>
          <label className="label label--spaced" htmlFor="time-limit">Secondi/domanda</label>
          <select id="time-limit" className="field" value={timeLimit} onChange={e => setTimeLimit(e.target.value)}>
            {TIME_LIMIT.choices.map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
      </div>
      <p className="error">{error}</p>
      <button className="btn btn--primary btn--block btn--large" onClick={create}>Crea lobby</button>
    </section>
  );
}

function JoinRoom({ onJoin }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  return (
    <section className="card panel stack-sm">
      <h2 className="title">Entra in una lobby</h2>
      <div className="join stack-sm">
        <input className="field join__code" maxLength={ROOM_CODE_LENGTH} placeholder="CODICE" value={code} onChange={e => setCode(e.target.value)} />
        <p className="error">{error}</p>
        <button className="btn btn--primary btn--block btn--large" onClick={() => onJoin(code, setError)}>Entra</button>
        <p className="muted small">Oppure aspetta un invito: comparirà in alto a destra.</p>
      </div>
    </section>
  );
}

function History({ matches, onOpen }) {
  return (
    <section className="card panel">
      <h2 className="title title--spaced">Storico partite</h2>
      <div className="stack-xs">
        {matches.length === 0 && <p className="muted text-sm">Nessuna partita ancora. Crea la prima sfida!</p>}
        {matches.map(match => {
          const delta = match.eloAfter - match.eloBefore;
          return (
            <button key={match.matchId} className="row row--clickable" onClick={() => onOpen(match.matchId)}>
              <div>
                <div className="row__title">{match.topic} <span className="muted regular">· {match.placement}° su {match.players}</span></div>
                <div className="row__meta">{match.correctCount}/{match.total} corrette · {match.score} pt · {match.endedAt}</div>
              </div>
              <span className={cx('number', delta >= 0 ? 'positive' : 'negative')}>{delta >= 0 ? '+' : ''}{delta}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default function HomeView({ me, topics, emit, onJoin, onOpenMatch }) {
  return (
    <main className="stack-lg">
      <Profile me={me} />
      <div className="home__actions">
        <CreateRoom topics={topics} emit={emit} />
        <JoinRoom onJoin={onJoin} />
      </div>
      <History matches={me.history} onOpen={onOpenMatch} />
    </main>
  );
}
