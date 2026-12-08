import { useState } from 'react';
import { PRESETS, applyTheme } from '../lib/theme.js';
import { setSoundEnabled, sfx } from '../lib/sounds.js';
import { cx } from '../lib/format.js';

function ThemePicker() {
  const [active, setActive] = useState(null);
  return (
    <div className="presets">
      {PRESETS.map(([primary, secondary], i) => (
        <button
          key={primary + secondary}
          className={cx('preset', active === i && 'preset--active')}
          style={{ background: `linear-gradient(135deg, ${primary}, ${secondary})` }}
          onClick={() => { applyTheme(primary, secondary); setActive(i); }}
        />
      ))}
    </div>
  );
}

function SoundToggle() {
  const [on, setOn] = useState(true);
  const toggle = () => {
    setSoundEnabled(!on);
    setOn(!on);
    sfx.click();
  };
  return <button className="btn btn--ghost header__btn" title="Audio" onClick={toggle}>{on ? '🔊' : '🔇'}</button>;
}

export default function Header({ user, onLogo, onAdmin, onLeaderboard, onLogout }) {
  return (
    <header className="card header">
      <button className="header__brand" onClick={onLogo}>
        <div className="logo logo--small">🧠</div>
        <div>
          <h1 className="header__title">DuoDIEF</h1>
          <p className="header__subtitle">Sfida in tempo reale</p>
        </div>
      </button>
      <div className="header__actions">
        <ThemePicker />
        <SoundToggle />
        {user?.role === 'admin' && <button className="btn btn--ghost header__btn header__btn--bold" onClick={onAdmin}>⚙ Admin</button>}
        <button className="btn btn--ghost header__btn header__btn--bold" onClick={onLeaderboard}>🏆 Classifica</button>
        <div className="header__user">
          <span className="header__username">{user?.username}</span>
          <span className="muted small">ELO</span>
          <span className="header__elo">{user?.elo}</span>
        </div>
        <button className="btn btn--ghost header__btn" title="Esci" onClick={onLogout}>⎋</button>
      </div>
    </header>
  );
}
