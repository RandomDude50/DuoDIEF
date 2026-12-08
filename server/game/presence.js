// Chi è online: ogni utente può avere più socket (una per scheda aperta).
const socketsByUser = new Map(); // userId -> Set<socket>

export const socketsOf = userId => socketsByUser.get(userId) || [];
export const isOnline = userId => (socketsByUser.get(userId)?.size || 0) > 0;

export function addSocket(userId, socket) {
  if (!socketsByUser.has(userId)) socketsByUser.set(userId, new Set());
  socketsByUser.get(userId).add(socket);
}

export function removeSocket(userId, socket) {
  socketsByUser.get(userId)?.delete(socket);
  if (!isOnline(userId)) socketsByUser.delete(userId);
}

export function emitToUser(userId, event, payload) {
  for (const socket of socketsOf(userId)) socket.emit(event, payload);
}
