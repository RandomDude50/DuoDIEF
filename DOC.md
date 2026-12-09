# DuoDIEF: architettura

## 1. Quadro generale

```
Browser (React)                      Server (Node.js)                 SQLite
┌──────────────────┐   REST /api    ┌──────────────────────┐        ┌────────┐
│ App.jsx          │ ─────────────► │ Express  (routes/)   │ ─────► │        │
│  └ views/        │   JSON + JWT   │                      │        │ quiz.db│
│                  │ ◄───────────── │                      │ ◄───── │        │
│ hooks/useSocket  │ ◄────────────► │ Socket.IO (game/)    │ ─────► │        │
└──────────────────┘   WebSocket    └──────────────────────┘        └────────┘
            └──────────── shared/constants.js ────────────┘
```

- **REST** per ciò che si chiede quando serve: login, profilo, classifica, storico, gestione quiz.
- **Socket.IO** per ciò che il server deve spingere ai giocatori: lobby, domande, risposte, inviti.
- **Server autorevole:** sorteggio, timer, punteggi ed ELO stanno solo sul server. La risposta corretta non arriva al browser prima del "reveal".
- **Un solo processo e una sola porta** in produzione: Node serve sia le API sia il client compilato.

## 2. Come collaborano React e Node

| Aspetto | Soluzione |
|---|---|
| Stesso linguaggio e stessi moduli | Moduli ES (`import`/`export`) su entrambi i lati |
| Contratto condiviso | Nomi degli eventi, limiti e stati stanno in `shared/constants.js` |
| Autenticazione unica | Lo stesso token JWT vale per REST (`Authorization: Bearer`) e per il socket (`auth.token`) |
| Dal server allo schermo | Evento socket → aggiornamento dello stato → React ridisegna |
| Sviluppo | Vite inoltra `/api` e `/socket.io` al server Node (`vite.config.js`) |

## 3. Client (`client/src/`)

### Componenti

```
App                     stato condiviso e navigazione
├── Header              tema, audio, pulsanti
├── Toasts              notifiche e inviti
├── AuthView            login / registrazione
├── HomeView            profilo, crea/entra, storico
├── LobbyView           giocatori, inviti, avvio
├── GameView            timer, opzioni, esito del turno
├── ResultsView         └── Podium
├── LeaderboardView
└── AdminView           ├── TopicList
                        ├── QuestionList
                        └── QuestionForm
```

**Flusso dei dati a senso unico:** lo stato condiviso sta in `App` e scende tramite props; i figli comunicano verso l'alto chiamando funzioni ricevute come props. Lo stato che serve a una sola vista (campi dei form, messaggi) resta dentro la vista.

### Hook

| Hook | Compito |
|---|---|
| `useSocket(token, handlers)` | Apre il socket al login, lo chiude al logout, restituisce `emit` |
| `useGame()` | `useReducer` con lo stato della partita (azioni: `question`, `choose`, `answered`, `reveal`, `reset`) |
| `useCountdown(...)` | Tempo rimanente alla scadenza e avviso a ogni secondo |
| `useToasts()` | Notifiche temporanee |
| `useQuizAdmin(visit)` | Dati e azioni della gestione quiz |

### Navigazione

Non c'è un router: `view` è una variabile di stato di `App`. Per home e classifica prima si caricano i dati e poi si cambia vista.

Ogni vista è avvolta in `<Activity>` (React 19): quando è nascosta resta montata, così i campi già compilati non si perdono.

### Stile

Tutto in `styles.css`, diviso in sezioni numerate. I colori del tema sono variabili CSS: `lib/theme.js` le cambia e salva la scelta. Le classi descrivono il ruolo (`.row`, `.option--correct`), non l'aspetto.

### Dati nel browser

`localStorage`: `qd_token` (sessione) e `qd_theme` (colori). Le chiavi sono le stesse della versione precedente.

## 4. Server (`server/`)

| File | Responsabilità |
|---|---|
| `index.js` | Avvio, `/health`, file statici, chiusura ordinata |
| `check-env.js` | Blocca l'avvio in produzione senza `JWT_SECRET` |
| `config.js` | Variabili d'ambiente e percorsi |
| `db.js`, `seed.js` | Connessione, schema, migrazioni, domande iniziali |
| `auth.js` | Token JWT e middleware `requireAuth` / `requireAdmin` |
| `validation.js` | Controllo dei dati in ingresso |
| `routes/` | `auth.js`, `player.js`, `admin.js` |
| `game/socket.js` | Eventi del client → azioni sulle stanze |
| `game/Room.js` | Una stanza: giocatori, domande, timer, risposte |
| `game/room-store.js` | Elenco delle stanze attive e codici |
| `game/presence.js` | Chi è online (più schede per utente) |
| `game/results.js` | Classifica, ELO, salvataggio in transazione |
| `elo.js`, `match-data.js` | Calcolo ELO e dati di una partita |
| `make-admin.js`, `import-questions.js` | Script da terminale |

## 5. API REST

Tutte sotto `/api`. Gli errori hanno la forma `{ "error": "messaggio" }`.

| Metodo e percorso | Accesso | Uso |
|---|---|---|
| `POST /auth/signup`, `POST /auth/login` | libero | restituiscono `{ token, user }` |
| `GET /me` | utente | profilo, statistiche, ultime 20 partite |
| `GET /topics` | utente | topic giocabili |
| `GET /leaderboard` | utente | primi 50 per ELO |
| `GET /matches/:id` | partecipante | risultati di una partita |
| `GET`, `POST /admin/topics` | admin | elenco e creazione |
| `PATCH`, `DELETE /admin/topics/:id` | admin | rinomina, ripristina, elimina (soft) |
| `GET /admin/topics/:id/questions` | admin | domande del topic |
| `POST /admin/questions` | admin | nuova domanda |
| `PATCH`, `DELETE /admin/questions/:id` | admin | modifica, ripristina, elimina (soft) |

`GET /health` (fuori da `/api`) controlla il database.

## 6. Eventi Socket.IO

Dal client al server. La risposta `{ ok }` o `{ error }` arriva nella callback.

| Evento | Dati |
|---|---|
| `room:create` | `{ topicId, nQuestions, timeLimit }` |
| `room:join` | `{ code }` |
| `room:invite` | `{ username }` |
| `room:start`, `room:leave` | nessuno |
| `answer` | `{ index }` (senza callback) |

Dal server al client.

| Evento | Quando |
|---|---|
| `room:state` | cambia la stanza (giocatori, stato); `null` se non si è più in nessuna stanza |
| `game:question` | nuovo turno, senza la risposta corretta; dopo una riconnessione include `chosenIndex` e `score` |
| `game:answered` | qualcuno ha risposto: `{ answered, total }` |
| `game:reveal` | tutti hanno risposto o il tempo è scaduto |
| `game:over` | fine partita, con i risultati personali |
| `invite:received` | invito da un altro utente |

## 7. Ciclo di una partita

```
room:create ──► lobby ──► room:start ──► ┌─► game:question
                                         │        │ answer (game:answered)
                                         │        ▼
                                         │   game:reveal ── attesa REVEAL_MS
                                         └────────┘  (finché ci sono domande)
                                                  ▼
                               salvataggio + ELO ──► game:over
```

Un giocatore che chiude tutte le sue schede in lobby esce dalla stanza. Durante la partita resta iscritto e, se si ricollega, ritrova la domanda in corso, la risposta già data e il punteggio. Se nel frattempo la partita è finita, torna alla home.

## 8. Database

Schema invariato (`schema.sql`): `users`, `topics`, `questions`, `matches`, `match_players`, `match_answers`. Un database creato con la versione precedente funziona senza conversioni.

Domande e topic non si cancellano mai: `active = 0`, così lo storico resta leggibile.

## 9. Differenze rispetto alla versione precedente

**Struttura:** client riscritto in React; Tailwind via CDN e `<style>` sostituiti da `styles.css`; librerie incluse nella build; server in moduli ES e diviso per responsabilità; serve `npm run build`; Node 22.12 o superiore.

**Comportamento:** stesse API, stessi eventi, stesse schermate. Le differenze note, oltre alle correzioni della sezione 10:

- Dopo un ricaricamento seguito da logout, la vecchia versione mostrava il campo Email anche nel form di accesso. Ora non compare.
- Rimosso l'evento `room:closed`: il server non lo inviava mai.
- Il messaggio di errore per `JWT_SECRET` mancante rimanda al README (il file `.env.example` non esiste più).

## 10. Errori corretti (presenti anche nella versione precedente)

| Problema | Correzione |
|---|---|
| Dati socket malformati (es. `null`) terminavano il processo Node | `game/socket.js` intercetta l'errore e risponde "Richiesta non valida" |
| Avviare una lobby il cui topic era rimasto senza domande terminava il processo | L'avvio viene rifiutato con un messaggio |
| Con più schede aperte potevano restare lobby fantasma | La stanza si cerca per utente; le altre schede vengono avvisate |
| Chi si ricollegava dopo la fine della partita restava bloccato sulla domanda | Il server invia `room:state` nullo e il client torna alla home |
| Dopo una riconnessione la risposta data e il punteggio sembravano persi | Il server li rimanda con la domanda in corso |
| Dopo aver eliminato il topic aperto, il pannello domande restava visibile | Il pannello si chiude |
| Login o registrazione con campi non testuali davano errore 500 | Ora rispondono 401 o 400 |

**Test:** `test/e2e.js` copre server e protocollo, non l'interfaccia.
