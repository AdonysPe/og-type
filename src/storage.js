// Preferencias y mejores marcas en localStorage. Si el navegador lo bloquea, la app sigue funcionando.
const PREFS_KEY = 'ogtype-prefs';

function read(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Almacenamiento no disponible: no guardamos nada.
  }
}

const DEFAULT_PREFS = { mode: 'palabras', duration: 30, language: 'es', accents: true, sound: true };

const MODES = ['palabras', 'codigo', 'citas', 'zen'];
const DURATIONS = [15, 30, 60, 120];

/** Preferencias guardadas, con valores por defecto si faltan o no son válidos (30 s, palabras). */
export function loadPrefs() {
  const prefs = { ...DEFAULT_PREFS, ...read(PREFS_KEY, {}) };
  prefs.duration = Number(prefs.duration);
  if (!DURATIONS.includes(prefs.duration)) prefs.duration = DEFAULT_PREFS.duration;
  if (!MODES.includes(prefs.mode)) prefs.mode = DEFAULT_PREFS.mode;
  return prefs;
}
export const savePrefs = (prefs) => write(PREFS_KEY, prefs);

const bestKey = ({ mode, language, duration }) =>
  `ogtype-best-${mode}-${language}-${mode === 'zen' ? 'libre' : duration}`;

export const loadBest = (test) => Number(read(bestKey(test), 0)) || 0;

/** Guarda la marca si supera a la anterior. Devuelve true si es un nuevo récord. */
export function saveBest(test, wpm) {
  if (wpm <= loadBest(test)) return false;
  write(bestKey(test), wpm);
  return true;
}
