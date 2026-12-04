// Sonidos de teclado grabados (button-sounds, MIT). Los MP3 se cargan desde su CDN
// la primera vez que se usan, así que la app no carga audio hasta que hace falta.
import { load, press, release } from 'button-sounds';

const SOUNDS = {
  key: 'hi75-soft',
  space: 'hi75-space',
  ui: 'ps5-dull',
  on: 'tonal-on',
  off: 'tonal-off',
};

// Variación de tono pequeña para que pulsar muchas veces no suene mecánico.
const PITCH = 0.06;
const VOLUME = 0.45;
// Un tono algo más grave marca el error sin añadir otro sonido.
const ERROR_RATE = 0.78;

let enabled = false;

const randomRate = () => 1 + (Math.random() * 2 - 1) * PITCH;

function play(variant, name, { rate = randomRate(), volume = VOLUME } = {}) {
  if (!enabled) return;
  (variant === 'press' ? press : release)(name, { playbackRate: rate, volume });
}

export function setSoundEnabled(value) {
  enabled = value;
  if (enabled) Object.values(SOUNDS).forEach(load);
}

export const isSoundEnabled = () => enabled;

export const keyDown = ({ space = false, error = false } = {}) =>
  play('press', space ? SOUNDS.space : SOUNDS.key, error ? { rate: ERROR_RATE } : {});

export const keyUp = ({ space = false } = {}) =>
  play('release', space ? SOUNDS.space : SOUNDS.key, { volume: VOLUME * 0.6 });

/** Clic suave al pulsar y soltar un botón de la interfaz. */
export function bindButtonSound(button) {
  button.addEventListener('pointerdown', () => {
    play('press', SOUNDS.ui);
    window.addEventListener('pointerup', () => play('release', SOUNDS.ui), { once: true });
  });
}

/** Suena siempre al cambiar el ajuste, para confirmar que se activó o se silenció. */
export function playToggle(on) {
  const name = on ? SOUNDS.on : SOUNDS.off;
  load(name);
  press(name, { volume: VOLUME });
}
