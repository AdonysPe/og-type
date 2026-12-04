// Punto de entrada: conecta la lógica de la prueba con la interfaz, el teclado y los sonidos.
import * as test from './typing-test.js';
import { renderWords, paintWord, placeCaret, scrollToWord } from './render.js';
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
  durations: $('#durations'),
  chrome: $$('.chrome'),
  result: {
    wpm: $('#result-wpm'),
    accuracy: $('#result-accuracy'),
    config: $('#result-config'),
    words: $('#result-words'),
    best: $('#result-best'),
  },
};

const MODE_LABELS = { palabras: 'palabras', codigo: 'código', citas: 'citas', zen: 'zen' };

const prefs = loadPrefs();
let current;
let ticker = 0;
let scroll = 0;

/* ---------- Ciclo de vida de la prueba ---------- */

function newTest() {
  clearInterval(ticker);
  current = test.createTest(prefs);
  scroll = 0;
  renderWords(ui.words, current.words);
  ui.input.value = '';
  ui.timer.textContent = test.isTimed(current) ? prefs.duration : '0';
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
}

function tick() {
  const now = Date.now();
  const remaining = test.remainingSeconds(current, now);
  ui.timer.textContent = test.isTimed(current) ? Math.ceil(remaining) : current.typed.length;
  ui.liveWpm.textContent = `${test.stats(current, now).wpm} ppm`;
  if (remaining <= 0) endTest();
}

function endTest() {
  clearInterval(ticker);
  test.finish(current, Date.now());
  setTyping(false);
  showResult();
}

function showResult() {
  const { wpm, accuracy, words } = test.stats(current, current.finishedAt);
  const record = words > 0 && saveBest(current, wpm);
  const best = loadBest(current);
  const length = test.isTimed(current) ? `${current.duration}s` : 'libre';

  ui.result.wpm.textContent = wpm;
  ui.result.accuracy.textContent = accuracy === null ? '—' : `${accuracy}%`;
  ui.result.config.textContent = `${MODE_LABELS[current.mode]} · ${current.language} · ${length}`;
  ui.result.words.textContent = `${words} palabras`;
  ui.result.best.textContent = record ? '¡nuevo récord!' : best ? `mejor: ${best} ppm` : '';

  ui.testSection.hidden = true;
  ui.resultSection.hidden = false;
  $('#again').focus();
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
  if (test.isFinished(current)) return;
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
    b.setAttribute('aria-pressed', Number(b.dataset.duration) === prefs.duration);
    b.disabled = prefs.mode === 'zen';
  });
  $$('[data-language]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.language === prefs.language));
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
  ['[data-duration]', (b) => ({ duration: Number(b.dataset.duration) })],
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

ui.soundToggle.addEventListener('click', () => {
  updatePrefs({ sound: !prefs.sound });
  sound.playToggle(prefs.sound);
  ui.input.focus();
});

for (const id of ['#restart', '#again']) {
  const button = $(id);
  sound.bindButtonSound(button);
  button.addEventListener('click', newTest);
}

// Las posiciones del cursor dependen del ancho del texto: se recalculan al cambiar el tamaño.
window.addEventListener('resize', () => current && !test.isFinished(current) && refreshWord());
document.fonts?.ready.then(() => current && refreshWord());

applyPrefs();
newTest();
