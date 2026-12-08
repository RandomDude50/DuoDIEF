// Valori usati sia dal server (Node) sia dal client (React): definiti una volta sola,
// così il "contratto" tra le due parti non può disallinearsi.

// Eventi Socket.IO
export const EVENTS = {
  // client -> server
  ROOM_CREATE: 'room:create',
  ROOM_JOIN: 'room:join',
  ROOM_INVITE: 'room:invite',
  ROOM_START: 'room:start',
  ROOM_LEAVE: 'room:leave',
  ANSWER: 'answer',
  // server -> client
  ROOM_STATE: 'room:state',
  GAME_QUESTION: 'game:question',
  GAME_ANSWERED: 'game:answered',
  GAME_REVEAL: 'game:reveal',
  GAME_OVER: 'game:over',
  INVITE_RECEIVED: 'invite:received'
};

// Messaggio con cui il server rifiuta un socket senza token valido
export const UNAUTHORIZED = 'unauthorized';

export const ROOM_STATUS = { LOBBY: 'lobby', PLAYING: 'playing', FINISHED: 'finished' };

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 8;
export const ROOM_CODE_LENGTH = 5;

export const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
export const OPTIONS_COUNT = OPTION_LETTERS.length;

// Impostazioni della lobby: min/max sono imposti dal server, choices sono proposte dal client
export const QUESTION_COUNT = { min: 3, max: 20, choices: [5, 10], default: 10 };
export const TIME_LIMIT = { min: 5, max: 30, choices: [10, 15, 20, 30], default: 15 };
