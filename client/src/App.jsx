// Componente radice: sessione, navigazione tra le viste ed eventi in tempo reale.
// Lo stato condiviso sta qui e scende ai componenti tramite props.
import { Activity, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { EVENTS, ROOM_STATUS, UNAUTHORIZED } from '../../shared/constants.js';
import { api, getToken, setToken } from './lib/api.js';
import { sfx } from './lib/sounds.js';
import { useSocket } from './hooks/useSocket.js';
import { useGame } from './hooks/useGame.js';
import { useToasts } from './hooks/useToasts.js';
import Header from './components/Header.jsx';
import Toasts from './components/Toasts.jsx';
import AuthView from './views/AuthView.jsx';
import HomeView from './views/HomeView.jsx';
import LobbyView from './views/LobbyView.jsx';
import GameView from './views/GameView.jsx';
import ResultsView from './views/ResultsView.jsx';
import LeaderboardView from './views/LeaderboardView.jsx';
import AdminView from './views/admin/AdminView.jsx';

// <Activity> nasconde una vista senza smontarla: i campi compilati restano al loro posto.
function Screen({ visible, children }) {
  return <Activity mode={visible ? 'visible' : 'hidden'}>{children}</Activity>;
}

export default function App() {
  const [session, setSession] = useState(getToken);
  const [view, setView] = useState(session ? null : 'auth'); // null = caricamento iniziale
  const [user, setUser] = useState(null);
  const [home, setHome] = useState(null);       // { me, topics }
  const [leaderboard, setLeaderboard] = useState(null);
  const [results, setResults] = useState(null); // { id, data }
  const [adminVisit, setAdminVisit] = useState(0);
  const [room, setRoom] = useState(null);
  const roomRef = useRef(null);                 // stanza attuale, leggibile subito dagli eventi socket
  const resultsCount = useRef(0);
  const [game, dispatch] = useGame();
  const { toasts, showToast, dismiss } = useToasts();

  const updateRoom = next => {
    roomRef.current = next;
    setRoom(next);
  };

  // ---------- Sessione ----------
  const login = token => {
    setToken(token);
    setSession(token);
  };

  const logout = () => {
    setToken(null);
    setSession(null);
    setUser(null);
    setHome(null);
    setLeaderboard(null);
    setResults(null);
    updateRoom(null);
    dispatch({ type: 'reset' });
    setView('auth');
  };

  // ---------- Navigazione: prima si caricano i dati, poi si cambia vista ----------
  const loadHome = async () => {
    const [me, topics] = await Promise.all([api('/me'), api('/topics')]);
    setUser(me.user);
    setHome({ me, topics });
  };

  const goHome = async () => {
    await loadHome();
    setView('home');
  };

  const openLeaderboard = async () => {
    setLeaderboard(await api('/leaderboard'));
    setView('leaderboard');
  };

  const openAdmin = () => {
    setAdminVisit(n => n + 1);
    setView('admin');
  };

  const showResults = data => {
    dispatch({ type: 'reset' });
    setResults({ id: ++resultsCount.current, data });
    setView('results');
    window.scrollTo({ top: 0 });
  };

  const openMatch = async matchId => {
    try {
      showResults(await api(`/matches/${matchId}`));
    } catch (err) {
      showToast(err.message);
    }
  };

  // ---------- Tempo reale ----------
  const joinRoom = (code, onError = showToast) => {
    sfx.click();
    emit(EVENTS.ROOM_JOIN, { code }, reply => reply.error && onError(reply.error));
  };

  const leaveLobby = () => emit(EVENTS.ROOM_LEAVE, {}, async () => {
    await goHome();
    updateRoom(null);
  });

  const chooseAnswer = index => {
    dispatch({ type: 'choose', index });
    emit(EVENTS.ANSWER, { index });
    sfx.click();
  };

  const emit = useSocket(session, {
    connect_error: err => {
      if (err.message === UNAUTHORIZED) logout();
    },
    [EVENTS.ROOM_STATE]: next => {
      if (!next) { // il server dice che non siamo (più) in nessuna stanza
        if (!roomRef.current) return;
        updateRoom(null);
        dispatch({ type: 'reset' });
        showToast('La stanza non è più disponibile');
        // Si cambia vista subito: se il server si sta riavviando il caricamento può fallire
        setView('home');
        loadHome().catch(err => showToast(err.message));
        return;
      }
      const wasPlaying = roomRef.current?.status === ROOM_STATUS.PLAYING;
      updateRoom(next);
      if (next.status === ROOM_STATUS.LOBBY) setView('lobby');
      else if (!wasPlaying) setView('game');
    },
    [EVENTS.GAME_QUESTION]: question => {
      dispatch({ type: 'question', question });
      setView('game');
    },
    [EVENTS.GAME_ANSWERED]: progress => dispatch({ type: 'answered', progress }),
    [EVENTS.GAME_REVEAL]: reveal => {
      dispatch({ type: 'reveal', reveal, userId: user?.id });
      if (reveal.round.find(r => r.userId === user?.id)?.isCorrect) sfx.correct();
      else sfx.wrong();
    },
    [EVENTS.GAME_OVER]: data => {
      updateRoom(null);
      showResults(data);
      const mine = data.podium.find(p => p.userId === data.me.userId);
      setUser(current => current && { ...current, elo: mine.eloAfter });
      if (mine.placement === 1) {
        sfx.finish();
        setTimeout(() => confetti({ particleCount: 140, spread: 80, origin: { y: 0.5 } }), 2400);
      }
    },
    [EVENTS.INVITE_RECEIVED]: invite => {
      sfx.correct();
      showToast(<><b>{invite.from}</b> ti invita a una sfida di <b>{invite.topic}</b></>, {
        actions: [
          { label: 'Accetta', primary: true, onClick: () => joinRoom(invite.code) },
          { label: 'Ignora' }
        ],
        ms: 20000
      });
    }
  });

  // All'avvio e dopo il login
  useEffect(() => {
    if (!session) return;
    loadHome()
      // Se nel frattempo il socket ci ha riportati in una stanza, si resta lì
      .then(() => { if (!roomRef.current) setView('home'); })
      .catch(err => (err.status === 401 ? logout() : showToast(err.message)));
  }, [session]); // eslint-disable-line react-hooks/exhaustive-deps

  const showHeader = view !== null && view !== 'auth';

  return (
    <>
      <div className="orb orb--primary" />
      <div className="orb orb--secondary" />
      <div className="page">
        <Screen visible={showHeader}>
          <Header
            user={user}
            onLogo={() => { if (view !== 'game' && view !== 'lobby') goHome(); }}
            onAdmin={openAdmin}
            onLeaderboard={() => { if (view !== 'game') openLeaderboard(); }}
            onLogout={logout}
          />
        </Screen>
        <Toasts toasts={toasts} onDismiss={dismiss} />

        <Screen visible={view === 'auth'}>
          <AuthView onAuthenticated={login} />
        </Screen>
        <Screen visible={view === 'home'}>
          {home && <HomeView me={home.me} topics={home.topics} emit={emit} onJoin={joinRoom} onOpenMatch={openMatch} />}
        </Screen>
        <Screen visible={view === 'lobby'}>
          {room && (
            <LobbyView room={room} userId={user?.id} emit={emit} onLeave={leaveLobby} onCopied={() => showToast('Codice copiato')} />
          )}
        </Screen>
        <Screen visible={view === 'game'}>
          <GameView game={game} userId={user?.id} onChoose={chooseAnswer} />
        </Screen>
        <Screen visible={view === 'results'}>
          {results && (
            <ResultsView key={results.id} results={results.data} userId={user?.id} onHome={goHome} onLeaderboard={openLeaderboard} />
          )}
        </Screen>
        <Screen visible={view === 'leaderboard'}>
          {leaderboard && (
            <LeaderboardView players={leaderboard} userId={user?.id} onBack={() => (room ? setView('lobby') : goHome())} />
          )}
        </Screen>
        <Screen visible={view === 'admin'}>
          {user && <AdminView visit={adminVisit} onBack={goHome} />}
        </Screen>
      </div>
    </>
  );
}
