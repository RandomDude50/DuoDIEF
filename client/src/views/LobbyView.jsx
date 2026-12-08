// Sala d'attesa: giocatori, inviti, avvio.
import { useState } from 'react';
import { EVENTS, MIN_PLAYERS } from '../../../shared/constants.js';
import { cx } from '../lib/format.js';

export default function LobbyView({ room, userId, emit, onLeave, onCopied }) {
  const [inviteName, setInviteName] = useState('');
  const [notice, setNotice] = useState(null); // { text, tone } dopo un'azione

  // Un aggiornamento della stanza riporta il messaggio a quello di default
  const [shownRoom, setShownRoom] = useState(room);
  if (room !== shownRoom) {
    setShownRoom(room);
    setNotice(null);
  }

  const isHost = room.hostId === userId;
  const enoughPlayers = room.players.length >= MIN_PLAYERS;
  let hint = 'In attesa che l\'host avvii la partita…';
  if (isHost) hint = enoughPlayers ? 'Pronti? Avvia quando vuoi.' : 'Invita almeno un altro giocatore per iniziare.';
  const message = notice ?? { text: hint, tone: 'muted' };

  const copyCode = () => {
    navigator.clipboard?.writeText(room.code);
    onCopied();
  };

  const invite = () => {
    const username = inviteName.trim();
    if (!username) return;
    emit(EVENTS.ROOM_INVITE, { username }, reply => {
      setNotice(reply.error
        ? { text: reply.error, tone: 'negative' }
        : { text: `Invito inviato a ${username}`, tone: 'positive' });
      if (!reply.error) setInviteName('');
    });
  };

  const start = () => emit(EVENTS.ROOM_START, {}, reply => reply.error && setNotice({ text: reply.error, tone: message.tone }));

  return (
    <main className="card sheet">
      <div className="lobby__head">
        <p className="label">Codice stanza</p>
        <button className="lobby__code" title="Clicca per copiare" onClick={copyCode}>{room.code}</button>
        <p className="lobby__info">{room.topic.name} · {room.nQuestions} domande · {room.timeLimit}s a domanda</p>
      </div>

      <h3 className="subtitle subtitle--spaced">
        Giocatori <span className="muted text-sm medium">({room.players.length}/{room.maxPlayers})</span>
      </h3>
      <ul className="lobby__players">
        {room.players.map(p => (
          <li key={p.userId} className={cx('row', !p.connected && 'faded')}>
            <span className="strong">
              {p.userId === room.hostId && '👑 '}{p.username}
              {p.userId === userId && <> <span className="muted small">(tu)</span></>}
            </span>
            <span className="lobby__elo">ELO {p.elo}</span>
          </li>
        ))}
      </ul>

      <div className="lobby__invite">
        <input className="field" placeholder="Invita per username" value={inviteName} onChange={e => setInviteName(e.target.value)} />
        <button className="btn btn--ghost lobby__invite-btn" onClick={invite}>Invita</button>
      </div>
      <p className={cx('message', 'lobby__message', message.tone)}>{message.text}</p>

      <div className="lobby__footer">
        <button className="btn btn--ghost lobby__leave" onClick={onLeave}>← Esci</button>
        {isHost && <button className="btn btn--primary lobby__start" disabled={!enoughPlayers} onClick={start}>Avvia partita</button>}
      </div>
    </main>
  );
}
