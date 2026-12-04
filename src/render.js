// Todo lo que toca el DOM del texto: crear palabras, colorear letras, mover el cursor y las líneas.

export function renderWords(container, words) {
  const fragment = document.createDocumentFragment();
  for (const word of words) {
    const wordEl = document.createElement('span');
    wordEl.className = 'word';
    for (const char of word) wordEl.append(letter(char));
    fragment.append(wordEl);
  }
  container.replaceChildren(fragment);
}

function letter(char, extra = false) {
  const el = document.createElement('span');
  el.className = extra ? 'letter extra' : 'letter';
  el.textContent = char;
  return el;
}

/** Colorea una palabra según lo escrito; `done` marca las palabras ya confirmadas. */
export function paintWord(wordEl, target, typed, { done = false } = {}) {
  wordEl.querySelectorAll('.extra').forEach((el) => el.remove());
  [...wordEl.children].forEach((el, i) => {
    el.classList.toggle('correct', i < typed.length && typed[i] === target[i]);
    el.classList.toggle('incorrect', i < typed.length && typed[i] !== target[i]);
  });
  for (const char of typed.slice(target.length)) wordEl.append(letter(char, true));
  wordEl.classList.toggle('current', !done);
  wordEl.classList.toggle('missed', done && typed !== target);
}

/** Coloca el cursor antes de la letra `position` (o al final); `scroll` es el desplazamiento actual del texto. */
export function placeCaret(caret, wordEl, position, scroll) {
  const letters = wordEl.children;
  const atEnd = position >= letters.length;
  const ref = letters[Math.min(position, letters.length - 1)];
  // Las letras miden su posición respecto a .words (su ancestro posicionado), igual que el cursor.
  const x = ref.offsetLeft + (atEnd ? ref.offsetWidth : 0);
  caret.style.transform = `translate(${x}px, ${wordEl.offsetTop - scroll}px)`;
}

/** Desplaza el texto para que la palabra actual quede en la segunda línea. Devuelve el desplazamiento. */
export function scrollToWord(container, wordEl) {
  const offset = Math.max(0, wordEl.offsetTop - wordEl.offsetHeight);
  container.style.transform = `translateY(${-offset}px)`;
  return offset;
}
