import { MEDALS, cx } from '../lib/format.js';

export default function LeaderboardView({ players, userId, onBack }) {
  return (
    <main className="card sheet">
      <div className="page-head">
        <h2 className="title title--large">🏆 Classifica globale</h2>
        <button className="btn btn--ghost btn--small" onClick={onBack}>← Indietro</button>
      </div>
      <div className="stack-xs">
        {players.map((p, i) => (
          <div key={p.id} className={cx('row', p.id === userId && 'row--me')}>
            <div className="leaderboard__player">
              <span className="leaderboard__position">{MEDALS[i] || i + 1}</span>
              <div>
                <div className="row__title">{p.username}</div>
                <div className="row__meta">{p.played} partite · {p.wins} vittorie</div>
              </div>
            </div>
            <span className="leaderboard__elo">{p.elo}</span>
          </div>
        ))}
      </div>
    </main>
  );
}
