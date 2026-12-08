// Effetti sonori generati con la Web Audio API: nessun file audio.
let enabled = true;
let context;

export const setSoundEnabled = value => { enabled = value; };

function beep(frequencies, duration = 0.12, type = 'triangle', volume = 0.12) {
  if (!enabled) return;
  try {
    context ??= new (window.AudioContext || window.webkitAudioContext)();
    if (context.state === 'suspended') context.resume();
    frequencies.forEach((frequency, i) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const start = context.currentTime + i * duration;
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      oscillator.connect(gain);
      gain.connect(context.destination);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration * 1.5);
      oscillator.start(start);
      oscillator.stop(start + duration * 1.5);
    });
  } catch { /* audio non disponibile: il gioco continua */ }
}

export const sfx = {
  click: () => beep([800], 0.05, 'sine', 0.05),
  correct: () => beep([523, 659, 784], 0.1),
  wrong: () => beep([180, 110], 0.15, 'sawtooth'),
  finish: () => beep([440, 554, 659, 880], 0.12),
  tick: () => beep([1000], 0.04, 'square', 0.04)
};
