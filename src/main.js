// Punto de entrada: conecta la lógica de la prueba con la interfaz, el teclado y los sonidos.
import * as test from './typing-test.js';
import { renderWords, paintWord, placeCaret, scrollToWord } from './render.js';
import { renderResult } from './results.js';
import * as sound from './sounds.js';
import { loadPrefs, savePrefs, loadBest, saveBest } from './storage.js';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const ui = {
  testSection: $('#test'),
  resultSection: $('#result'),
  words: $('#words'),
  caret: $('#caret'),
  input: $('#input'),
  timer: $('#timer'),
  liveWpm: $('#live-wpm'),
  currentWord: $('#current-word'),
  soundToggle: $('#sound-toggle'),
  accentsToggle: $('#accents-toggle'),
  chrome: $$('.chrome'),
  result: {
    wpm: $('#result-wpm'),
    accuracy: $('#result-accuracy'),
    delta: $('#result-delta'),
    deltaLabel: $('#result-delta-label'),
    config: $('#result-config'),
    words: $('#result-words'),
    chart: $('#result-chart'),
    axisMid: $('#result-axis-mid'),
    axisEnd: $('#result-axis-end'),
    keysPanel: $('#result-keys'),
    keyboard: $('#result-keyboard'),
    chips: $('#result-chips'),
    nextText: $('#result-next'),
    practiceKeys: $('#practice-keys'),
  },
};

const MODE_LABELS = { palabras: 'palabras', codigo: 'código', citas: 'citas', zen: 'zen' };

const prefs = loadPrefs();
let current;
let ticker = 0;
let deadline = 0;
let scroll = 0;

// Tras terminar, los resultados quedan bloqueados un momento: así un espacio o un Enter
// que se escribía justo al acabar no reinicia la prueba antes de poder leerlos.
const RESULT_LOCK_MS = 1500;
let resultLock = 0;
const resultsLocked = () => resultLock !== 0;

/* ---------- Ciclo de vida de la prueba ---------- */

/** Empieza una prueba con las preferencias; `options` permite repetir un texto o centrarse en teclas. */
function newTest(options = {}) {
  stopClock();
  unlockResults({ focus: false });
  current = test.createTest({ ...prefs, ...options });
  scroll = 0;
  renderWords(ui.words, current.words);
  ui.input.value = '';
  renderTimer(Date.now());
  ui.liveWpm.textContent = '0 ppm';
  ui.testSection.hidden = false;
  ui.resultSection.hidden = true;
  setTyping(false);
  refreshWord();
  ui.input.focus();
}

function startIfNeeded() {
  if (current.startedAt) return;
  test.start(current, Date.now());
  setTyping(true);
  ticker = setInterval(tick, 100);
  // Fin exacto de la cuenta atrás, aunque el intervalo se retrase (pestaña en segundo plano).
  if (test.isTimed(current)) deadline = setTimeout(endTest, current.duration * 1000);
}

function stopClock() {
  clearInterval(ticker);
  clearTimeout(deadline);
}

/** Segundos finales en los que la cuenta atrás se pone roja y parpadea. */
const warningSeconds = (duration) => Math.min(10, Math.ceil(duration / 3));
const CRITICAL_SECONDS = 3;

/** Cuenta atrás en las pruebas con tiempo; en zen (sin límite) muestra las palabras escritas. */
function renderTimer(now) {
  const timed = test.isTimed(current);
  ui.timer.classList.toggle('is-count', !timed);
  if (!timed) {
    ui.timer.textContent = current.typed.length;
    ui.timer.classList.remove('is-warning', 'is-critical');
    return 1;
  }
  const remaining = test.remainingSeconds(current, now);
  const shown = Math.max(0, Math.ceil(remaining));
  ui.timer.textContent = shown;
  const running = current.startedAt > 0 && !test.isFinished(current);
  ui.timer.classList.toggle('is-warning', running && shown <= warningSeconds(current.duration));
  ui.timer.classList.toggle('is-critical', running && shown <= CRITICAL_SECONDS);
  return remaining;
}

function tick() {
  if (test.isFinished(current)) return;
  const now = Date.now();
  test.sample(current, now);
  const remaining = renderTimer(now);
  ui.liveWpm.textContent = `${test.stats(current, now).wpm} ppm`;
  if (remaining <= 0) endTest();
}

/** True si se acabó el tiempo: termina la prueba en vez de aceptar más letras. */
function timeIsUp() {
  if (!current.startedAt || !test.isTimed(current)) return false;
  if (test.remainingSeconds(current, Date.now()) > 0) return false;
  endTest();
  return true;
}

function endTest() {
  stopClock();
  const now = Date.now();
  test.sample(current, now);
  test.finish(current, now);
  renderTimer(now);
  setTyping(false);
  showResult();
}

function showResult() {
  const result = test.stats(current, current.finishedAt);
  const previousBest = loadBest(current);
  // Las rondas de teclas concretas usan palabras elegidas a propósito: no cuentan como marca.
  if (result.words > 0 && !current.focusKeys) saveBest(current, result.wpm);

  renderResult(ui.result, {
    ...result,
    previousBest,
    samples: current.samples,
    errors: current.errors,
    top: test.topErrors(current),
    typo: test.firstTypo(current),
    config: describe(current),
    language: current.language,
  });

  ui.testSection.hidden = true;
  ui.resultSection.hidden = false;
  lockResults();
}

function resultButtons() {
  return $$('.result-actions button');
}

function lockResults() {
  clearTimeout(resultLock);
  ui.resultSection.classList.add('is-locked');
  ui.resultSection.style.setProperty('--lock-ms', `${RESULT_LOCK_MS}ms`);
  resultButtons().forEach((b) => b.setAttribute('aria-disabled', 'true'));
  // Nada tiene el foco mientras dura el bloqueo, así ninguna tecla activa un botón.
  document.activeElement?.blur();
  resultLock = setTimeout(() => unlockResults(), RESULT_LOCK_MS);
}

function unlockResults({ focus = true } = {}) {
  clearTimeout(resultLock);
  resultLock = 0;
  ui.resultSection.classList.remove('is-locked');
  resultButtons().forEach((b) => b.removeAttribute('aria-disabled'));
  if (focus && !ui.resultSection.hidden) {
    (ui.result.practiceKeys.hidden ? $('#repeat') : ui.result.practiceKeys).focus();
  }
}

// Fase de captura: se adelanta a los atajos (Esc) y a los botones mientras dura el bloqueo.
document.addEventListener('keydown', (event) => {
  if (!resultsLocked()) return;
  if ([' ', 'Enter', 'Escape', 'Tab'].includes(event.key)) {
    event.preventDefault();
    event.stopPropagation();
  }
}, true);
document.addEventListener('click', (event) => {
  if (resultsLocked() && event.target.closest('.result-actions')) {
    event.preventDefault();
    event.stopPropagation();
  }
}, true);

/** Resumen de la configuración de una prueba, p. ej. «palabras · es sin tildes · 30s». */
function describe({ mode, language, accents, duration, focusKeys }) {
  const length = mode === 'zen' ? 'libre' : `${duration}s`;
  const lang = language === 'es' && !accents && mode !== 'codigo' ? 'es sin tildes' : language;
  const focus = focusKeys?.length ? ` · teclas ${focusKeys.join(' ')}` : '';
  return `${MODE_LABELS[mode]} · ${lang} · ${length}${focus}`;
}

/** Mientras se escribe, la barra y las pistas se ocultan y salen del orden de tabulación. */
function setTyping(active) {
  document.body.classList.toggle('is-typing', active);
  ui.chrome.forEach((el) => { el.inert = active; });
}

/* ---------- Pintado de la palabra actual ---------- */

function refreshWord() {
  const index = test.currentIndex(current);
  const wordEl = ui.words.children[index];
  if (!wordEl) return;
  paintWord(wordEl, current.words[index], current.current);
  scroll = scrollToWord(ui.words, wordEl);
  placeCaret(ui.caret, wordEl, current.current.length, scroll);
  ui.currentWord.textContent = `Palabra actual: ${current.words[index]}`;
}

function commit() {
  const index = test.currentIndex(current);
  const typed = current.current;
  if (!test.commitWord(current, Date.now())) return;
  paintWord(ui.words.children[index], current.words[index], typed, { done: true });
  ui.input.value = '';
  if (test.isFinished(current)) endTest();
  else refreshWord();
}

/* ---------- Teclado ---------- */

ui.input.addEventListener('input', () => {
  if (test.isFinished(current) || timeIsUp()) return;
  // En móviles, al pegar o con autocompletado pueden llegar varias palabras a la vez:
  // cada espacio confirma la palabra anterior, igual que la barra espaciadora.
  const parts = ui.input.value.split(/\s/);
  const last = parts.pop();
  if (parts.length || last) startIfNeeded();
  for (const part of parts) {
    test.setCurrent(current, part);
    commit();
    if (test.isFinished(current)) return;
  }
  const correct = test.setCurrent(current, last);
  ui.input.value = current.current;
  sound.keyDown({ error: !correct });
  refreshWord();
});

ui.input.addEventListener('keydown', (event) => {
  if (event.key !== ' ') return;
  event.preventDefault();
  if (test.isFinished(current) || timeIsUp()) return;
  if (current.current) sound.keyDown({ space: true });
  commit();
});

ui.input.addEventListener('keyup', (event) => {
  if (event.key.length === 1 || event.key === 'Backspace') sound.keyUp({ space: event.key === ' ' });
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    event.preventDefault();
    newTest();
    return;
  }
  // Cualquier letra fuera del campo devuelve el foco al texto para seguir escribiendo.
  const typingKey = event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
  const onControl = event.target.closest('button, input, a');
  if (typingKey && !onControl && !ui.testSection.hidden) ui.input.focus();
});

/* ---------- Ajustes ---------- */

function applyPrefs() {
  $$('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === prefs.mode));
  $$('[data-duration]').forEach((b) => {
    // En zen no hay límite de tiempo: ninguna duración aparece seleccionada, pero se pueden pulsar.
    b.setAttribute('aria-pressed', prefs.mode !== 'zen' && Number(b.dataset.duration) === prefs.duration);
  });
  $$('[data-language]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.language === prefs.language));
  ui.accentsToggle.setAttribute('aria-pressed', prefs.accents);
  ui.accentsToggle.disabled = prefs.language !== 'es' || prefs.mode === 'codigo';
  ui.soundToggle.setAttribute('aria-pressed', prefs.sound);
  ui.soundToggle.title = prefs.sound ? 'Silenciar teclas' : 'Activar sonido de teclas';
  sound.setSoundEnabled(prefs.sound);
}

function updatePrefs(changes) {
  Object.assign(prefs, changes);
  savePrefs(prefs);
  applyPrefs();
}

const settings = [
  ['[data-mode]', (b) => ({ mode: b.dataset.mode })],
  // Elegir una duración desde zen vuelve a una prueba con tiempo.
  ['[data-duration]', (b) => ({ duration: Number(b.dataset.duration), ...(prefs.mode === 'zen' && { mode: 'palabras' }) })],
  ['[data-language]', (b) => ({ language: b.dataset.language })],
];
for (const [selector, toChange] of settings) {
  $$(selector).forEach((button) => {
    sound.bindButtonSound(button);
    button.addEventListener('click', () => {
      updatePrefs(toChange(button));
      newTest();
    });
  });
}

sound.bindButtonSound(ui.accentsToggle);
ui.accentsToggle.addEventListener('click', () => {
  updatePrefs({ accents: !prefs.accents });
  newTest();
});

ui.soundToggle.addEventListener('click', () => {
  updatePrefs({ sound: !prefs.sound });
  sound.playToggle(prefs.sound);
  ui.input.focus();
});

const actions = {
  '#restart': () => newTest(),
  '#again': () => newTest(),
  // Repite el mismo texto con la misma configuración que la prueba anterior.
  '#repeat': () => newTest({ ...current, words: current.words }),
  '#practice-keys': () => newTest({
    mode: 'palabras',
    focusKeys: test.topErrors(current).map(({ key }) => key),
  }),
};
for (const [selector, action] of Object.entries(actions)) {
  const button = $(selector);
  sound.bindButtonSound(button);
  button.addEventListener('click', action);
}

// Al volver a la pestaña, el contador se pone al día (y termina la prueba si ya acabó el tiempo).
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && current?.startedAt) tick();
});

// Las posiciones del cursor dependen del ancho del texto: se recalculan al cambiar el tamaño.
window.addEventListener('resize', () => current && !test.isFinished(current) && refreshWord());
document.fonts?.ready.then(() => current && refreshWord());

applyPrefs();
newTest();
