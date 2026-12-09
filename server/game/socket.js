// Protocollo Socket.IO: riceve gli eventi del client e li traduce in azioni sulle stanze.
// Ogni gestore restituisce la risposta ({ ok } oppure { error }) da passare alla callback del client.
import {
  EVENTS, ROOM_STATUS, UNAUTHORIZED, MIN_PLAYERS, MAX_PLAYERS, QUESTION_COUNT, TIME_LIMIT
} from '../../shared/constants.js';
import { db } from '../db.js';
import { verifyToken } from '../auth.js';
import { addSocket, removeSocket, isOnline, socketsOf, emitToUser } from './presence.js';
import { createRoom, findRoom, findRoomOfUser } from './room-store.js';

const fail = error => ({ error });
const OK = { ok: true };
const NO_QUESTIONS = 'Nessuna domanda disponibile in questo topic';

const countQuestions = topicId =>
  db.prepare('SELECT COUNT(*) AS n FROM questions WHERE topic_id = ? AND active = 1').get(topicId).n;

const clamp = (n, { min, max }) => Math.min(max, Math.max(min, Number.isFinite(n) ? n : min));

// La stanza a cui è collegata questa socket
const roomOf = socket => findRoom(socket.data.roomCode);

// Toglie l'utente dalla stanza e scollega tutte le sue schede.
// Le schede diverse da quella che ha fatto la richiesta vengono avvisate con uno stato nullo.
function removeFromRoom(room, userId, requester) {
  room.removePlayer(userId);
  for (const socket of socketsOf(userId)) {
    if (socket.data.roomCode !== room.code) continue;
    room.detach(socket);
    if (socket !== requester) socket.emit(EVENTS.ROOM_STATE, null);
  }
  if (room.players.size === 0) return room.destroy();
  room.broadcastState();
}

// Prima di entrare in un'altra stanza si lascia la lobby attuale; una partita in corso invece blocca.
function leavePreviousRoom(socket) {
  const previous = findRoomOfUser(socket.data.user.id);
  if (!previous) return null;
  if (previous.status === ROOM_STATUS.PLAYING) return fail('Sei già in una partita in corso');
  removeFromRoom(previous, socket.data.user.id, socket);
  return null;
}

// Connessione o riconnessione: se l'utente è in una stanza (altra scheda, partita in corso) lo si riaggancia,
// altrimenti riceve uno stato nullo, così un client rimasto su una stanza chiusa torna alla home.
function resumeRoom(socket) {
  const { id } = socket.data.user;
  const room = findRoomOfUser(id);
  if (!room) return socket.emit(EVENTS.ROOM_STATE, null);
  room.attach(socket);
  socket.emit(EVENTS.ROOM_STATE, room.publicState());
  if (room.isQuestionOpen()) socket.emit(EVENTS.GAME_QUESTION, room.resumePayload(id));
  room.broadcastState();
}

function handleCreate(io, socket, options) {
  const blocked = leavePreviousRoom(socket);
  if (blocked) return blocked;

  const topic = db.prepare('SELECT id, name FROM topics WHERE id = ? AND active = 1').get(Number(options.topicId));
  if (!topic) return fail('Topic non valido');
  const available = countQuestions(topic.id);
  if (available === 0) return fail(NO_QUESTIONS);

  const { user } = socket.data;
  const room = createRoom({
    io,
    hostId: user.id,
    topic,
    nQuestions: Math.min(clamp(Number(options.nQuestions), QUESTION_COUNT), available),
    timeLimit: clamp(Number(options.timeLimit), TIME_LIMIT)
  });
  room.addPlayer(user);
  room.attach(socket);
  room.broadcastState();
  return { ok: true, code: room.code };
}

function handleJoin(socket, options) {
  const room = findRoom(String(options.code || '').toUpperCase().trim());
  if (!room) return fail('Stanza non trovata');

  const { user } = socket.data;
  if (room.players.has(user.id)) { // già dentro (es. altra scheda): riaggancia
    room.attach(socket);
    socket.emit(EVENTS.ROOM_STATE, room.publicState());
    return OK;
  }
  if (room.status !== ROOM_STATUS.LOBBY) return fail('La partita è già iniziata');
  if (room.players.size >= MAX_PLAYERS) return fail('Stanza piena');
  const blocked = leavePreviousRoom(socket);
  if (blocked) return blocked;

  room.addPlayer(user);
  room.attach(socket);
  room.broadcastState();
  return OK;
}

function handleInvite(socket, options) {
  const room = roomOf(socket);
  if (room?.status !== ROOM_STATUS.LOBBY) return fail('Nessuna lobby attiva');

  const { user } = socket.data;
  const target = db.prepare('SELECT id, username FROM users WHERE username = ?').get(String(options.username || '').trim());
  if (!target) return fail('Utente non trovato');
  if (target.id === user.id) return fail('Non puoi invitare te stesso');
  if (!isOnline(target.id)) return fail(`${target.username} non è online`);

  emitToUser(target.id, EVENTS.INVITE_RECEIVED, { code: room.code, from: user.username, topic: room.topic.name });
  return OK;
}

function handleStart(socket) {
  const room = roomOf(socket);
  if (room?.status !== ROOM_STATUS.LOBBY) return fail('Nessuna lobby attiva');
  if (room.hostId !== socket.data.user.id) return fail('Solo l\'host può avviare');
  if (room.players.size < MIN_PLAYERS) return fail(`Servono almeno ${MIN_PLAYERS} giocatori`);
  // Le domande potrebbero essere state eliminate mentre la lobby era aperta
  if (countQuestions(room.topic.id) === 0) return fail(NO_QUESTIONS);
  room.start();
  return OK;
}

function handleLeave(socket) {
  const room = roomOf(socket);
  if (room?.status === ROOM_STATUS.PLAYING) return fail('Partita in corso');
  if (room) removeFromRoom(room, socket.data.user.id, socket);
  return OK;
}

function handleDisconnect(socket) {
  const { id } = socket.data.user;
  removeSocket(id, socket);
  if (isOnline(id)) return; // un'altra scheda è ancora aperta
  // Si cerca per utente: la scheda chiusa per ultima può non essere quella collegata alla stanza
  const room = findRoomOfUser(id);
  if (!room) return;

  if (room.status === ROOM_STATUS.LOBBY) return removeFromRoom(room, id);
  if (room.status === ROOM_STATUS.PLAYING) {
    if (room.connectedPlayers().length === 0) return room.destroy();
    room.broadcastState();
    room.revealIfAllAnswered();
  }
}

export function attachGame(io) {
  io.use((socket, next) => {
    const user = verifyToken(socket.handshake.auth?.token || '');
    if (!user) return next(new Error(UNAUTHORIZED));
    socket.data.user = { id: user.id, username: user.username };
    next();
  });

  io.on('connection', socket => {
    addSocket(socket.data.user.id, socket);
    resumeRoom(socket);

    // Registra un evento "richiesta/risposta": il risultato del gestore va alla callback del client
    // I dati arrivano dal client e possono avere qualsiasi forma: un errore non deve fermare il server
    const onRequest = (event, handler) => {
      socket.on(event, (options, reply) => {
        let result;
        try {
          result = handler(options ?? {});
        } catch (err) {
          console.error(`Errore su ${event}:`, err.message);
          result = fail('Richiesta non valida');
        }
        if (typeof reply === 'function') reply(result);
      });
    };
    onRequest(EVENTS.ROOM_CREATE, options => handleCreate(io, socket, options));
    onRequest(EVENTS.ROOM_JOIN, options => handleJoin(socket, options));
    onRequest(EVENTS.ROOM_INVITE, options => handleInvite(socket, options));
    onRequest(EVENTS.ROOM_START, () => handleStart(socket));
    onRequest(EVENTS.ROOM_LEAVE, () => handleLeave(socket));

    socket.on(EVENTS.ANSWER, payload => roomOf(socket)?.answer(socket.data.user.id, payload?.index));
    socket.on('disconnect', () => handleDisconnect(socket));
  });
}
