// Una stanza di gioco: giocatori in lobby e svolgimento della partita.
// Lo stato vive in memoria; il database si usa per estrarre le domande e salvare il risultato.
import { EVENTS, ROOM_STATUS, MAX_PLAYERS, OPTIONS_COUNT } from '../../shared/constants.js';
import { config } from '../config.js';
import { db } from '../db.js';
import { getMatchPayload } from '../match-data.js';
import { isOnline, socketsOf, emitToUser } from './presence.js';
import { saveMatch } from './results.js';

const NETWORK_TOLERANCE_MS = 400;

export class Room {
  constructor({ io, code, hostId, topic, nQuestions, timeLimit, onDestroy }) {
    Object.assign(this, { io, code, hostId, topic, nQuestions, timeLimit, onDestroy });
    this.status = ROOM_STATUS.LOBBY;
    this.players = new Map(); // userId -> { userId, username, elo, score, answers }
  }

  get limitMs() {
    return this.timeLimit * 1000;
  }

  // ---------- Giocatori ----------
  addPlayer(user) {
    const { elo } = db.prepare('SELECT elo FROM users WHERE id = ?').get(user.id);
    this.players.set(user.id, { userId: user.id, username: user.username, elo, score: 0, answers: [] });
  }

  removePlayer(userId) {
    this.players.delete(userId);
    if (this.hostId === userId) this.hostId = this.players.keys().next().value;
  }

  connectedPlayers() {
    return [...this.players.values()].filter(p => isOnline(p.userId));
  }

  // ---------- Socket ----------
  attach(socket) {
    socket.join(this.code);
    socket.data.roomCode = this.code;
  }

  detach(socket) {
    socket.leave(this.code);
    socket.data.roomCode = null;
  }

  broadcast(event, payload) {
    this.io.to(this.code).emit(event, payload);
  }

  publicState() {
    return {
      code: this.code,
      hostId: this.hostId,
      topic: this.topic,
      nQuestions: this.nQuestions,
      timeLimit: this.timeLimit,
      status: this.status,
      maxPlayers: MAX_PLAYERS,
      players: [...this.players.values()].map(p => ({
        userId: p.userId, username: p.username, elo: p.elo, connected: isOnline(p.userId)
      }))
    };
  }

  broadcastState() {
    this.broadcast(EVENTS.ROOM_STATE, this.publicState());
  }

  // ---------- Partita ----------
  start() {
    // Sorteggio unico, lato server: tutti ricevono le stesse domande nello stesso ordine.
    this.questions = db.prepare('SELECT * FROM questions WHERE topic_id = ? AND active = 1 ORDER BY RANDOM() LIMIT ?')
      .all(this.topic.id, this.nQuestions)
      .map(q => ({ ...q, options: JSON.parse(q.options) }));
    this.nQuestions = this.questions.length;
    this.status = ROOM_STATUS.PLAYING;
    this.startedAt = new Date().toISOString().replace('T', ' ').slice(0, 19);
    this.qIndex = -1;
    for (const player of this.players.values()) {
      player.score = 0;
      player.answers = [];
    }
    this.broadcastState();
    this.nextQuestion();
  }

  nextQuestion() {
    this.qIndex++;
    if (this.qIndex >= this.questions.length) return this.finish();
    this.current = { startedAt: Date.now(), open: true, answered: new Set() };
    this.broadcast(EVENTS.GAME_QUESTION, this.questionPayload());
    clearTimeout(this.revealTimer);
    this.revealTimer = setTimeout(() => this.reveal(), this.limitMs + NETWORK_TOLERANCE_MS);
  }

  isQuestionOpen() {
    return this.status === ROOM_STATUS.PLAYING && Boolean(this.current?.open);
  }

  // La risposta corretta non viene mai inviata prima del reveal.
  questionPayload() {
    const question = this.questions[this.qIndex];
    return {
      index: this.qIndex,
      total: this.questions.length,
      category: this.topic.name,
      text: question.text,
      options: question.options,
      timeLimitMs: this.limitMs,
      remainingMs: Math.max(0, this.limitMs - (Date.now() - this.current.startedAt))
    };
  }

  // Per chi si riconnette: la domanda aperta più la risposta già data e il punteggio
  resumePayload(userId) {
    const player = this.players.get(userId);
    return {
      ...this.questionPayload(),
      chosenIndex: player.answers[this.qIndex]?.chosenIndex ?? null,
      score: player.score
    };
  }

  answer(userId, index) {
    if (!this.isQuestionOpen()) return;
    const player = this.players.get(userId);
    if (!player || this.current.answered.has(userId)) return;
    if (!Number.isInteger(index) || index < 0 || index >= OPTIONS_COUNT) return;

    const question = this.questions[this.qIndex];
    const timeMs = Math.min(this.limitMs, Date.now() - this.current.startedAt);
    const isCorrect = index === question.correct_index;
    // 500 punti per la risposta corretta + fino a 500 di bonus velocità
    const points = isCorrect ? Math.round(500 + 500 * (1 - timeMs / this.limitMs)) : 0;
    player.score += points;
    player.answers[this.qIndex] = { questionId: question.id, chosenIndex: index, isCorrect, timeMs, points };
    this.current.answered.add(userId);

    const online = this.connectedPlayers();
    this.broadcast(EVENTS.GAME_ANSWERED, {
      answered: online.filter(p => this.current.answered.has(p.userId)).length,
      total: online.length
    });
    this.revealIfAllAnswered();
  }

  revealIfAllAnswered() {
    if (this.connectedPlayers().every(p => this.current?.answered.has(p.userId))) this.reveal();
  }

  reveal() {
    if (!this.current?.open) return;
    this.current.open = false;
    clearTimeout(this.revealTimer);
    const question = this.questions[this.qIndex];

    const round = [...this.players.values()].map(player => {
      // Chi non ha risposto in tempo registra una risposta vuota
      player.answers[this.qIndex] ??= {
        questionId: question.id, chosenIndex: null, isCorrect: false, timeMs: this.limitMs, points: 0
      };
      const { chosenIndex, isCorrect, points } = player.answers[this.qIndex];
      return { userId: player.userId, chosenIndex, isCorrect, points };
    });

    this.broadcast(EVENTS.GAME_REVEAL, {
      index: this.qIndex,
      correctIndex: question.correct_index,
      explanation: question.explanation,
      round,
      scoreboard: this.scoreboard(),
      last: this.qIndex === this.questions.length - 1
    });
    this.nextTimer = setTimeout(() => this.nextQuestion(), config.revealMs);
  }

  scoreboard() {
    return [...this.players.values()]
      .map(p => ({ userId: p.userId, username: p.username, score: p.score }))
      .sort((a, b) => b.score - a.score);
  }

  finish() {
    this.status = ROOM_STATUS.FINISHED;
    const { matchId, userIds } = saveMatch(this);
    for (const userId of userIds) emitToUser(userId, EVENTS.GAME_OVER, getMatchPayload(matchId, userId));
    this.destroy();
  }

  destroy() {
    clearTimeout(this.revealTimer);
    clearTimeout(this.nextTimer);
    this.onDestroy();
    for (const player of this.players.values()) {
      for (const socket of socketsOf(player.userId)) this.detach(socket);
    }
  }
}
