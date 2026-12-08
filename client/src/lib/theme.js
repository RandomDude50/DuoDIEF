// Temi colore: aggiornano le variabili CSS definite in styles.css.
const STORAGE_KEY = 'qd_theme';

export const PRESETS = [
  ['#8b5cf6', '#ec4899'], ['#10b981', '#06b6d4'], ['#f59e0b', '#ef4444'],
  ['#3b82f6', '#8b5cf6'], ['#ec4899', '#f43f5e']
];

export function applyTheme(primary, secondary) {
  const rgb = [1, 3, 5].map(i => parseInt(primary.slice(i, i + 2), 16)).join(',');
  const variables = {
    '--primary-hex': primary,
    '--primary-light': primary,
    '--secondary-accent': secondary,
    '--primary-glow': `rgba(${rgb},.45)`,
    '--primary-glow-strong': `rgba(${rgb},.75)`,
    '--primary-bg-alpha': `rgba(${rgb},.18)`,
    '--primary-gradient': `linear-gradient(135deg, ${primary} 0%, ${secondary} 100%)`
  };
  for (const [name, value] of Object.entries(variables)) document.documentElement.style.setProperty(name, value);
  localStorage.setItem(STORAGE_KEY, JSON.stringify([primary, secondary]));
}

export function applyStoredTheme() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (stored) applyTheme(...stored);
  } catch { /* valore corrotto: resta il tema di default */ }
}
