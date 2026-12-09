# DuoDIEF

Quiz multiplayer in tempo reale, in stile Kahoot semplificato, con classifica ELO.

**Stack:** React (compilato con Vite) · Node.js con Express e Socket.IO · SQLite. L'architettura è spiegata in [DOC.md](DOC.md), le note operative (configurazione, database, debug) in [DEVELOPER.md](DEVELOPER.md).

## Funzionalità

- **Account:** registrazione e login (email o username), profilo con ELO, vittorie, sconfitte e accuratezza.
- **Topic:** domande di cultura generale suddivise per categoria. Ogni partita ne estrae N a caso tra quelle attive.
- **Lobby:** crea una stanza con codice, invita utenti online, avvia la partita (2-8 giocatori).
- **Partita sincrona:** stessa domanda per tutti, timer per turno, punti per correttezza e velocità.
- **Risultati:** podio animato, resoconto delle risposte, variazione ELO.
- **Classifica globale** ordinata per ELO e storico partite.
- **Admin:** gestione di topic e domande (crea, modifica, elimina, ripristina). Le eliminazioni sono soft: lo storico delle partite resta intatto.

## Requisiti

- Node.js 22.12 o superiore
- Strumenti di build per `better-sqlite3` (Python 3 e compilatore C/C++)

## Avvio

```bash
npm install
npm run build                          # compila il client React in client/dist
JWT_SECRET=una-stringa-segreta npm start
```

Apri `http://localhost:3000`.

Dopo ogni modifica al client (o dopo un `git pull`) va rieseguito `npm run build`.

In alternativa alle variabili inline, crea un file `.env` nella radice del progetto (`npm start` lo legge da solo):

```
NODE_ENV=production
JWT_SECRET=una-stringa-segreta
```

Come generare un segreto robusto: [DEVELOPER.md](DEVELOPER.md#jwt_secret).

### Sviluppo

Due terminali: il server Node si riavvia da solo, Vite aggiorna il browser a ogni salvataggio.

```bash
npm run dev:server    # API e Socket.IO sulla porta 3000
npm run dev           # interfaccia su http://localhost:5173
```

Stato del servizio: `GET /health` risponde `{"status":"ok"}` se il database è raggiungibile.

Variabili d'ambiente opzionali:

| Variabile | Default | Descrizione |
|---|---|---|
| `PORT` | `3000` | Porta del server |
| `NODE_ENV` | `development` | Con `production` il server si rifiuta di partire senza `JWT_SECRET` |
| `JWT_SECRET` | segreto di sviluppo | Chiave per i token di login (obbligatoria in produzione) |
| `DB_PATH` | `quiz.db` | Percorso del file SQLite |
| `REVEAL_MS` | `4500` | Durata in ms della schermata con la risposta corretta |

## Amministrazione

Un account diventa admin da terminale, con il suo username:

```bash
npm run admin -- alice            # promuove ad admin
npm run admin -- alice --revoke   # riporta a utente normale
```

Un admin vede il pulsante **⚙ Admin** nell'header e può:

- creare, rinominare, eliminare e ripristinare i topic;
- creare, modificare, eliminare e ripristinare le domande (4 opzioni, una corretta, spiegazione facoltativa).

**Eliminare** non cancella mai i dati: imposta `active = 0`. Una domanda eliminata non viene più sorteggiata, un topic eliminato non compare più tra quelli giocabili, ma le partite passate restano consultabili. Le modifiche valgono solo per le partite iniziate dopo il salvataggio.

## Importare domande

```bash
npm run import -- data/domande-demo.json
```

Lo script si può rilanciare: le domande già presenti vengono saltate. Ogni voce del file ha questa forma:

```json
{ "topic": "Storia", "text": "…?", "options": ["A", "B", "C", "D"], "correctIndex": 0, "explanation": "facoltativa" }
```

## Test

```bash
npm run test:e2e
```

Avvia un server di prova (database temporaneo) e verifica una partita completa a 2 giocatori, i permessi admin, il soft delete, i dati malformati e le riconnessioni.

## Struttura del progetto

```
duodief/
├── client/              # Interfaccia React
│   ├── index.html
│   └── src/
│       ├── App.jsx      # Sessione, navigazione, eventi in tempo reale
│       ├── styles.css   # Tutto lo stile
│       ├── views/       # Una vista per schermata
│       ├── components/  # Header, podio, notifiche
│       ├── hooks/       # Socket, stato partita, timer, notifiche
│       └── lib/         # API REST, suoni, temi
├── server/              # Backend Node.js
│   ├── index.js         # Entry point: Express + Socket.IO
│   ├── routes/          # API REST: auth, giocatore, admin
│   └── game/            # Stanze e partita in tempo reale
├── shared/
│   └── constants.js     # Costanti usate da client e server
├── data/                # Domande importabili
├── test/e2e.js          # Test end-to-end
├── schema.sql           # Schema del database
├── vite.config.js
├── README.md
├── DEVELOPER.md         # Note operative
└── DOC.md               # Architettura
```
