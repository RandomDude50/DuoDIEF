// Podio, variazione ELO e resoconto personale (a fine partita o dallo storico).
import Podium from '../components/Podium.jsx';
import { cx, seconds } from '../lib/format.js';

function Ranking({ players, userId }) {
  return (
    <div className="stack-xs">
      {players.map(p => {
        const delta = p.eloAfter - p.eloBefore;
        return (
          <div key={p.userId} className={cx('row', p.userId === userId && 'row--me')}>
            <div>
              <div className="row__title">{p.placement}° {p.username}</div>
              <div className="row__meta">{p.score} pt · {p.correctCount}/{p.total} corrette · {seconds(p.avgTimeMs)}s medi</div>
            </div>
            <div className="align-right">
              <div className="number">{p.eloAfter}</div>
              <div className={cx('delta', delta >= 0 ? 'positive' : 'negative')}>{delta >= 0 ? '▲ +' : '▼ '}{delta}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Answer({ answer, number }) {
  const { isCorrect, chosenIndex, correctIndex, options } = answer;
  return (
    <div className={cx('answer', isCorrect ? 'answer--correct' : 'answer--wrong')}>
      <div className="answer__meta">
        <span>Domanda {number}</span>
        <span>⏱ {seconds(answer.timeMs)}s · {answer.points} pt</span>
      </div>
      <div className="answer__question">{answer.text}</div>
      <div className="text-sm">
        {isCorrect ? '✅' : '❌'} Tua risposta:{' '}
        {chosenIndex === null ? <em className="muted">nessuna risposta (tempo scaduto)</em> : options[chosenIndex]}
      </div>
      {!isCorrect && <div className="answer__solution">✔ Corretta: {options[correctIndex]}</div>}
    </div>
  );
}

export default function ResultsView({ results, userId, onHome, onLeaderboard }) {
  const { match, podium, me } = results;
  return (
    <main className="stack-lg">
      <section className="card sheet center">
        <h2 className="arcade-title">★ PODIO ★</h2>
        <Podium ranking={podium} userId={userId} />
        <p className="results__meta">{match.topic} · {match.nQuestions} domande · {match.timeLimitS}s</p>
      </section>
      <section className="card panel">
        <h3 className="title title--spaced">Classifica e variazione ELO</h3>
        <Ranking players={podium} userId={userId} />
      </section>
      <section className="card panel">
        <h3 className="title title--spaced">Il tuo resoconto</h3>
        <div className="stack-sm">
          {me.answers.map((answer, i) => <Answer key={answer.position} answer={answer} number={i + 1} />)}
        </div>
      </section>
      <div className="results__actions">
        <button className="btn btn--primary results__home" onClick={onHome}>Torna alla home</button>
        <button className="btn btn--ghost results__leaderboard" onClick={onLeaderboard}>🏆 Classifica</button>
      </div>
    </main>
  );
}
