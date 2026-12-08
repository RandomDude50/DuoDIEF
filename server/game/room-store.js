// Registro delle stanze attive (in memoria: una sola istanza del server).
import { ROOM_CODE_LENGTH } from '../../shared/constants.js';
import { Room } from './Room.js';

const rooms = new Map(); // code -> Room
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // senza I, O, 0, 1: si confondono

function generateCode() {
  let code;
  do {
    code = Array.from({ length: ROOM_CODE_LENGTH }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
  } while (rooms.has(code));
  return code;
}

export const findRoom = code => rooms.get(code);
export const findRoomOfUser = userId => [...rooms.values()].find(room => room.players.has(userId));

export function createRoom(options) {
  const code = generateCode();
  const room = new Room({ ...options, code, onDestroy: () => rooms.delete(code) });
  rooms.set(code, room);
  return room;
}
