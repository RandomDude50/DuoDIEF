import { useEffect, useRef, useState } from 'react';

/** Millisecondi mancanti a `deadline`. `onSecond` è chiamata a ogni cambio di secondo. */
export function useCountdown(deadline, totalMs, running, onSecond) {
  const [snapshot, setSnapshot] = useState({ deadline: 0, left: totalMs });
  const onSecondRef = useRef(onSecond);
  useEffect(() => { onSecondRef.current = onSecond; });

  useEffect(() => {
    if (!running) return undefined; // fermo: resta l'ultimo valore
    let lastSecond = null;
    let interval = null;
    const tick = () => {
      const left = Math.max(0, deadline - Date.now());
      setSnapshot({ deadline, left });
      const second = Math.ceil(left / 1000);
      if (second !== lastSecond) onSecondRef.current(second);
      lastSecond = second;
      if (left <= 0) clearInterval(interval);
    };
    interval = setInterval(tick, 100);
    tick();
    return () => clearInterval(interval);
  }, [deadline, running]);

  return snapshot.deadline === deadline ? snapshot.left : totalMs;
}
