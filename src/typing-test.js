// Lógica pura de la prueba: sin DOM ni sonido, para que sea fácil de leer y de probar.
import { WORDS, CODE_SNIPPETS, QUOTES } from './words.js';

export const MODES = ['palabras', 'codigo', 'citas', 'zen'];
export const DURATIONS = [15, 30, 60, 120];

const WORD_COUNT = 200;
// Letras de más que se aceptan al final de una palabra antes de ignorar la tecla.
const MAX_EXTRA = 8;
// Mínimo de palabras distintas para armar una práctica centrada en ciertas teclas.
const MIN_FOCUS_WORDS = 6;

const ACCENTS = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ü: 'u', Á: 'A', É: 'E', Í: 'I', Ó: 'O', Ú: 'U', Ü: 'U' };

/** Quita tildes y diéresis; la ñ se mantiene porque es una letra propia. */
export const stripAccents = (text) => text.replace(/[áéíóúüÁÉÍÓÚÜ]/g, (char) => ACCENTS[char]);

const shuffle = (list) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const repeatTo = (list, count) => {
  const words = [];
  while (words.length < count) words.push(...shuffle(list));
  return words.slice(0, count);
};

const tokens = (lines) => shuffle(lines).join(' ').split(/\s+/);

function buildWords({ mode, language, accents, focusKeys }) {
  const clean = (words) => (language === 'es' && !accents ? words.map(stripAccents) : words);
  if (mode === 'codigo') return tokens([...CODE_SNIPPETS, ...CODE_SNIPPETS]);
  if (mode === 'citas') return clean(tokens(QUOTES[language]));

  const pool = clean(WORDS[language]);
  if (focusKeys?.length) {
    const focused = pool.filter((word) => focusKeys.some((key) => stripAccents(word).includes(key)));
    if (focused.length >= MIN_FOCUS_WORDS) return repeatTo(focused, WORD_COUNT);
  }
  return repeatTo(pool, WORD_COUNT);
}

/**
 * Crea una prueba. `focusKeys` arma el texto con palabras que contienen esas teclas;
 * `words` reutiliza un texto anterior para repetir exactamente la misma prueba.
 */
export function createTest({ mode, duration, language, accents = true, focusKeys = null, words = null }) {
  return {
    mode,
    duration,
    language,
    accents,
    focusKeys,
    words: words ? [...words] : buildWords({ mode, language, accents, focusKeys }),
    typed: [], // lo que se escribió en cada palabra ya confirmada
    current: '',
    startedAt: 0,
    finishedAt: 0,
    errors: {}, // tecla esperada → veces que se falló
    samples: [], // ppm de cada segundo, para la gráfica de ritmo
    sampled: 0, // caracteres correctos contados hasta la última muestra
  };
}

export const currentIndex = (test) => test.typed.length;
export const isTimed = (test) => test.mode !== 'zen';
export const isFinished = (test) => test.finishedAt > 0;

export function start(test, now) {
  if (!test.startedAt) test.startedAt = now;
}

/** Actualiza la palabra en curso. Devuelve si la última letra escrita es correcta. */
export function setCurrent(test, value) {
  const target = test.words[currentIndex(test)] ?? '';
  const previous = test.current;
  test.current = value.slice(0, target.length + MAX_EXTRA);
  const last = test.current.length - 1;
  const correct = last < 0 || test.current[last] === target[last];
  // Solo cuenta como error una letra nueva (no al borrar) que tenía una letra esperada.
  if (!correct && test.current.length > previous.length && last < target.length) {
    const key = stripAccents(target[last]).toLowerCase();
    test.errors[key] = (test.errors[key] ?? 0) + 1;
  }
  return correct;
}

/** Confirma la palabra en curso. Devuelve false si no había nada que confirmar. */
export function commitWord(test, now) {
  if (!test.current) return false;
  test.typed.push(test.current);
  test.current = '';
  if (currentIndex(test) >= test.words.length) finish(test, now);
  return true;
}

export function finish(test, now) {
  if (!test.finishedAt) test.finishedAt = now;
}

export function remainingSeconds(test, now) {
  if (!isTimed(test)) return Infinity;
  if (!test.startedAt) return test.duration;
  return Math.max(0, test.duration - (now - test.startedAt) / 1000);
}

const correctChars = (typed, target) =>
  [...typed].filter((char, i) => char === target[i]).length;

function countChars(test) {
  let correct = 0;
  let total = 0;
  test.typed.forEach((typed, i) => {
    const target = test.words[i];
    // El espacio cuenta como acierto solo si la palabra quedó perfecta.
    correct += correctChars(typed, target) + (typed === target ? 1 : 0);
    total += Math.max(typed.length, target.length) + 1;
  });
  const target = test.words[currentIndex(test)] ?? '';
  correct += correctChars(test.current, target);
  total += test.current.length;
  return { correct, total };
}

/** Guarda una muestra por cada segundo completo transcurrido (ppm de ese segundo). */
export function sample(test, now) {
  if (!test.startedAt) return;
  const seconds = Math.floor((now - test.startedAt) / 1000);
  const limit = isTimed(test) ? test.duration : Infinity;
  while (test.samples.length < Math.min(seconds, limit)) {
    const { correct } = countChars(test);
    // Cinco caracteres correctos son una palabra; un segundo es 1/60 de minuto.
    test.samples.push(Math.max(0, Math.round(((correct - test.sampled) / 5) * 60)));
    test.sampled = correct;
  }
}

export function stats(test, now) {
  const { correct, total } = countChars(test);
  const end = test.finishedAt || now;
  const elapsed = test.startedAt ? Math.max((end - test.startedAt) / 1000, 1) : 0;
  const limit = isTimed(test) ? test.duration : Infinity;
  const minutes = Math.min(elapsed, limit) / 60;

  return {
    // PPM usa la convención estándar de cinco caracteres correctos por palabra.
    wpm: minutes ? Math.round(correct / 5 / minutes) : 0,
    accuracy: total ? Math.round((correct / total) * 100) : null,
    words: test.typed.length,
  };
}

/** Teclas más falladas, de más a menos. */
export const topErrors = (test, count = 3) =>
  Object.entries(test.errors)
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([key, misses]) => ({ key, misses }));

/** Primera palabra escrita mal, para mostrarla como ejemplo («qeu → que»). */
export function firstTypo(test) {
  const index = test.typed.findIndex((typed, i) => typed !== test.words[i]);
  return index < 0 ? null : { typed: test.typed[index], target: test.words[index] };
}
