// Partita in corso: domanda, timer, risposte, esito del turno.
import { OPTION_LETTERS, TIME_LIMIT } from '../../../shared/constants.js';
import { useCountdown } from '../hooks/useCountdown.js';
import { sfx } from '../lib/sounds.js';
import { cx } from '../lib/format.js';

function Timer({ label, progress, secondsLeft, fraction }) {
  return (
    <div className="game__timer">
      <div className="game__counter">
        <span>{label}</span>
        <span className="game__seconds">{secondsLeft}</span>
      </div>
      <div className="track track--progress">
        <div className="progress-bar" style={{ width: `${progress}%` }} />
      </div>
      <div className="track track--timer">
        <div className={cx('timer-bar', fraction < 0.25 && 'timer-bar--urgent')} style={{ width: `${fraction * 100}%` }} />
      </div>
    </div>
  );
}

function Options({ question, chosen, reveal, mine, onChoose }) {
  const stateOf = index => {
    if (!reveal) return index === chosen && 'option--selected';
    if (index === reveal.correctIndex) return 'option--correct';
    if (index === mine?.chosenIndex && !mine.isCorrect) return 'option--incorrect';
    return false;
  };
  return (
    <div className="options">
      {question?.options.map((option, i) => (
        // la chiave include la domanda: a ogni turno i bottoni ripartono "puliti"
        <button
          key={`${question.index}-${i}`}
          className={cx('option', stateOf(i))}
          disabled={chosen !== null || Boolean(reveal)}
          onClick={() => onChoose(i)}
        >
          <span className="option__letter">{OPTION_LETTERS[i]}</span>
          <span>{option}</span>
        </button>
      ))}
    </div>
  );
}

function Feedback({ reveal, mine }) {
  const correct = mine?.isCorrect;
  let heading = 'Risposta errata!';
  if (correct) heading = `Esatta! +${mine.points} punti`;
  else if (mine && mine.chosenIndex === null) heading = 'Tempo scaduto!';
  return (
    <div className={cx('feedback', correct ? 'feedback--correct' : 'feedback--wrong')}>
      <h4 className="feedback__title">{heading}</h4>
      <p className="feedback__text">{reveal.explanation || ''}</p>
    </div>
  );
}

function Scoreboard({ players, userId }) {
  return (
    <div className="scoreboard">
      <h4 className="scoreboard__title">Classifica parziale</h4>
      {players.map((p, i) => (
        <div key={p.userId} className={cx('scoreboard__row', p.userId === userId && 'scoreboard__row--me')}>
          <span>{i + 1}. {p.username}</span>
          <span className="heading-font">{p.score}</span>
        </div>
      ))}
    </div>
  );
}

function waitingText({ chosen, answered, reveal }) {
  if (reveal) return reveal.last ? 'Calcolo risultati e ELO…' : '';
  if (chosen === null) return '';
  return answered ? `Risposte: ${answered.answered}/${answered.total}` : 'Risposta inviata! In attesa degli altri…';
}

export default function GameView({ game, userId, onChoose }) {
  const { question, deadline, chosen, reveal, score } = game;
  const totalMs = question?.timeLimitMs ?? TIME_LIMIT.default * 1000;

  const msLeft = useCountdown(deadline, totalMs, Boolean(question) && !reveal, second => {
    if (second > 0 && second <= 3 && chosen === null) sfx.tick();
  });

  const mine = reveal?.round.find(r => r.userId === userId);

  return (
    <main className="card sheet sheet--wide">
      <div className="game__head">
        <span className="badge badge--topic">{question?.category}</span>
        <div className="game__score">
          <span>🏆</span><span className="label">Punti:</span>
          <span className="game__score-value">{score}</span>
        </div>
      </div>

      <Timer
        label={question ? `Domanda ${question.index + 1} di ${question.total}` : 'Domanda 1 di 10'}
        progress={question ? ((question.index + 1) / question.total) * 100 : 10}
        secondsLeft={Math.ceil(msLeft / 1000)}
        fraction={msLeft / totalMs}
      />

      <h2 className="game__question">{question?.text}</h2>
      <Options question={question} chosen={chosen} reveal={reveal} mine={mine} onChoose={onChoose} />
      <p className="message game__waiting muted">{waitingText(game)}</p>
      {reveal && <Feedback reveal={reveal} mine={mine} />}
      {reveal && <Scoreboard players={reveal.scoreboard} userId={userId} />}
    </main>
  );
}
