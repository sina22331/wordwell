// input.js — physical keyboard and the on-screen keyboard, one input path.
// Letters fill the current word, Backspace deletes, Enter digs. The input
// never reaches the page while an overlay is open.

/**
 * Attach input handling. `hooks` supplies the live game actions:
 * onLetter, onBackspace, onEnter. Returns a small control object.
 */
export function wireInput(els, hooks) {
  let current = '';
  let enabled = true;

  function setEnabled(value) {
    enabled = value;
  }

  function getCurrent() {
    return current;
  }

  function setCurrent(value) {
    current = value;
    hooks.onCurrentChanged();
  }

  function pressLetter(letter, length) {
    if (!enabled) return;
    if (current.length < length) {
      current += letter;
      hooks.onCurrentChanged();
    }
  }

  function pressBackspace() {
    if (!enabled) return;
    if (current.length > 0) {
      current = current.slice(0, -1);
      hooks.onCurrentChanged();
    }
  }

  function pressEnter() {
    if (!enabled) return;
    hooks.onEnter(current);
  }

  function clearCurrent() {
    current = '';
    hooks.onCurrentChanged();
  }

  function handleKey(event) {
    if (!enabled) return;
    const length = hooks.wordLength();
    if (event.key === 'Enter') {
      event.preventDefault();
      pressEnter();
      return;
    }
    if (event.key === 'Backspace') {
      event.preventDefault();
      pressBackspace();
      return;
    }
    if (/^[a-zA-Z]$/.test(event.key)) {
      pressLetter(event.key.toUpperCase(), length);
    }
  }

  document.addEventListener('keydown', handleKey);

  els.keyboard.addEventListener('click', (event) => {
    const button = event.target.closest('[data-key]');
    if (!button) return;
    const key = button.dataset.key;
    if (key === 'Enter') pressEnter();
    else if (key === 'Backspace') pressBackspace();
    else pressLetter(key, hooks.wordLength());
  });

  return { getCurrent, setCurrent, clearCurrent, setEnabled, pressEnter };
}
