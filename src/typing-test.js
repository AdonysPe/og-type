// Lógica pura de la prueba: sin DOM ni sonido, para que sea fácil de leer y de probar.
import { WORDS, CODE_SNIPPETS, QUOTES } from './words.js';

export const MODES = ['palabras', 'codigo', 'citas', 'zen'];
export const DURATIONS = [15, 30, 60, 120];

const WORD_COUNT = 200;
// Letras de más que se aceptan al final de una palabra antes de ignorar la tecla.
const MAX_EXTRA = 8;

const shuffle = (list) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const tokens = (lines) => shuffle(lines).join(' ').split(/\s+/);

function buildWords(mode, language) {
  if (mode === 'codigo') return tokens([...CODE_SNIPPETS, ...CODE_SNIPPETS]);
  if (mode === 'citas') return tokens(QUOTES[language]);
  const words = [];
  while (words.length < WORD_COUNT) words.push(...shuffle(WORDS[language]));
  return words.slice(0, WORD_COUNT);
}

export function createTest({ mode, duration, language }) {
  return {
    mode,
    duration,
    language,
    words: buildWords(mode, language),
    typed: [], // lo que se escribió en cada palabra ya confirmada
    current: '',
    startedAt: 0,
    finishedAt: 0,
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
  test.current = value.slice(0, target.length + MAX_EXTRA);
  const last = test.current.length - 1;
  return last < 0 || test.current[last] === target[last];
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

export function stats(test, now) {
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
