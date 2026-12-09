// The copy button of the citation boxes (citebox.js), of the code blocks of the
// documents (document.js) and of the examples of the API page (api.js): in
// the top right corner of the text it copies (as on code blocks on GitHub),
// in the table of the API page beside the button that opens the example.  A
// click puts the text in the clipboard and shows a tick for a moment; where
// the browser refuses, the text is selected and the button says how to copy
// it by hand.

import { h, replace } from '../core/dom.js';
import { icon } from './icons.js';

export const COPIED = 'Copied';
export const SELECTED = 'Selected: press Ctrl+C (⌘C on a Mac) to copy';
const SHOWN_MS = 1600;

/** Select the whole text of the element `el`. */
export const selectText = (el) => getSelection().selectAllChildren(el);

/**
 * The button that copies the text of the element `target` as it is shown when
 * the button is clicked; `title` names the button ('Copy the citation' …).
 */
export function copyButton(target, title) {
  const button = h('button', { class: 'icon-button copy-button', type: 'button', title, 'aria-label': title }, icon('copy'));
  let reset = null;

  const name = (label) => {
    button.title = label;
    button.setAttribute('aria-label', label);
  };

  // copied: a tick for a moment; not possible: the text stays selected, to be copied by hand
  function done(ok) {
    if (ok) replace(button, icon('copied'));
    button.classList.toggle('copied', ok);
    name(ok ? COPIED : SELECTED);
    clearTimeout(reset);
    reset = setTimeout(() => {
      replace(button, icon('copy'));
      button.classList.remove('copied');
      name(title);
    }, SHOWN_MS);
  }

  button.addEventListener('click', () => {
    const fallback = () => {
      selectText(target);
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      done(ok);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(target.textContent).then(() => done(true), fallback);
    } else {
      fallback();
    }
  });
  return button;
}
