export const MEDALS = ['🥇', '🥈', '🥉'];

export const seconds = ms => (ms / 1000).toFixed(1);

/** Unisce le classi CSS, ignorando i valori falsi. */
export const cx = (...classes) => classes.filter(Boolean).join(' ');
