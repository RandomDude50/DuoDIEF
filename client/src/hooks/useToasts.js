import { useCallback, useRef, useState } from 'react';

/** Notifiche temporanee in alto a destra. */
export function useToasts() {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);

  const dismiss = useCallback(id => setToasts(list => list.filter(t => t.id !== id)), []);

  const showToast = useCallback((content, { actions = [], ms = 8000 } = {}) => {
    const id = ++nextId.current;
    setToasts(list => [...list, { id, content, actions }]);
    setTimeout(() => dismiss(id), ms);
  }, [dismiss]);

  return { toasts, showToast, dismiss };
}
