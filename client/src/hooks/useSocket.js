import { useCallback, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

/**
 * Una connessione Socket.IO legata al token: si apre al login e si chiude al logout.
 * `handlers` è un oggetto { evento: funzione }. Restituisce la funzione `emit`.
 */
export function useSocket(token, handlers) {
  const socketRef = useRef(null);
  const handlersRef = useRef(handlers);

  // I gestori cambiano a ogni render: il socket chiama sempre la versione più recente
  useEffect(() => { handlersRef.current = handlers; });

  useEffect(() => {
    if (!token) return undefined;
    const socket = io({ auth: { token } });
    socketRef.current = socket;
    for (const event of Object.keys(handlersRef.current)) {
      socket.on(event, payload => handlersRef.current[event](payload));
    }
    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token]);

  return useCallback((...args) => socketRef.current?.emit(...args), []);
}
