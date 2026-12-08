// Podio arcade: ordine visivo 2° - 1° - 3°. Le animazioni sono in styles.css.
import { MEDALS, cx } from '../lib/format.js';

export default function Podium({ ranking, userId }) {
  const [first, second, third] = ranking;
  const columns = [second, first, third].filter(Boolean);

  return (
    <div className="stage">
      {columns.map(player => {
        const position = Math.min(player.placement, 3);
        return (
          <div key={player.userId} className={`podium podium--${position}`}>
            {position === 1 && <div className="podium__crown">👑</div>}
            <div className="podium__medal">{MEDALS[position - 1]}</div>
            <div className={cx('podium__name', player.userId === userId && 'podium__name--me')}>{player.username}</div>
            <div className="podium__block">{player.placement}</div>
          </div>
        );
      })}
    </div>
  );
}
