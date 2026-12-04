// Pantalla de resultados: cifras, gráfica de ritmo, mapa de calor del teclado y siguiente paso.

const KEYBOARD_ROWS = {
  es: ['qwertyuiop', 'asdfghjklñ', 'zxcvbnm,.-'],
  en: ['qwertyuiop', 'asdfghjkl;', 'zxcvbnm,./'],
};
// Una barra por debajo de esta fracción de la mediana se marca como bajón.
const DIP = 0.6;

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderChart(container, samples) {
  const max = Math.max(...samples, 1);
  const dip = median(samples) * DIP;
  container.replaceChildren(...samples.map((value) => {
    const bar = el('span', value < dip ? 'bar dip' : 'bar');
    bar.style.height = `${Math.max(4, (value / max) * 100)}%`;
    return bar;
  }));
  const peak = samples.indexOf(max);
  container.setAttribute('aria-label', samples.length
    ? `Ritmo por segundo durante ${samples.length} segundos; máximo de ${max} ppm en el segundo ${peak + 1}.`
    : 'Sin datos de ritmo.');
}

function renderKeyboard(container, errors, language) {
  const max = Math.max(...Object.values(errors), 1);
  const rows = KEYBOARD_ROWS[language].map((row) => {
    const rowEl = el('span', 'key-row');
    for (const key of row) {
      const heat = (errors[key] ?? 0) / max;
      const keyEl = el('span', heat > 0.6 ? 'key hot' : 'key', key);
      // La intensidad del naranja es proporcional a los errores de esa tecla.
      if (heat) keyEl.style.setProperty('--heat', String(0.25 + heat * 0.75));
      rowEl.append(keyEl);
    }
    return rowEl;
  });
  container.replaceChildren(...rows);
}

function renderChips(container, top, typo) {
  const chips = top.map(({ key, misses }, i) =>
    el('span', 'chip', i === 0 ? `${key} · ${misses} ${misses === 1 ? 'error' : 'errores'}` : `${key} · ${misses}`));
  if (typo) chips.push(el('span', 'chip', `${typo.typed} → ${typo.target}`));
  container.replaceChildren(...chips);
}

/**
 * Pinta el resultado. `data` trae las cifras ya calculadas para que este módulo solo dibuje.
 */
export function renderResult(ui, data) {
  const { wpm, accuracy, words, previousBest, samples, errors, top, typo, config, language } = data;

  ui.wpm.textContent = wpm;
  ui.accuracy.textContent = accuracy === null ? '—' : `${accuracy}%`;
  if (previousBest) {
    const delta = wpm - previousBest;
    ui.delta.textContent = delta > 0 ? `+${delta}` : String(delta);
    ui.deltaLabel.textContent = delta > 0 ? '¡nuevo récord!' : `vs. tu mejor marca (${previousBest})`;
  } else {
    ui.delta.textContent = words ? '★' : '—';
    ui.deltaLabel.textContent = words ? 'primera marca guardada' : 'sin marca todavía';
  }
  ui.config.textContent = config;
  ui.words.textContent = `${words} palabras`;

  renderChart(ui.chart, samples);
  ui.axisEnd.textContent = `${samples.length} s`;
  ui.axisMid.textContent = samples.length > 1 ? `${Math.round(samples.length / 2)} s` : '';

  const hasErrors = top.length > 0;
  ui.keysPanel.hidden = !hasErrors;
  if (hasErrors) {
    renderKeyboard(ui.keyboard, errors, language);
    ui.keyboard.setAttribute('aria-label',
      `Teclas con más errores: ${top.map(({ key, misses }) => `${key} (${misses})`).join(', ')}.`);
    renderChips(ui.chips, top, typo);
  }

  ui.practiceKeys.hidden = !hasErrors;
  ui.nextText.textContent = hasErrors
    ? `Una ronda centrada en ${top.map(({ key }) => key).join(', ')}, las teclas que más fallaste.`
    : 'Sin errores de tecla. Repite la prueba o sube la duración.';
}
