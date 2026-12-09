// The pages made from the documents of docs/ (Docs, Data format, Identifiers,
// Versions and citing, API), loaded by main.js.  The build writes their text
// and, on every page but API, the list "On this page" (tools/mundlib/site.py);
// here every code block gets the copy button of copy.js, and the list, where
// there is one, marks the section being read.  The addresses of the API page
// are completed by api.js.

import { h } from '../core/dom.js';
import { copyButton } from './copy.js';

const COPY_TITLE = 'Copy the code';

/** Each code block in a box with the copy button in its top right corner. */
function addCopyButtons(article) {
  for (const pre of article.querySelectorAll('pre.code')) {
    const wrap = h('div', { class: 'code-wrap' });
    pre.replaceWith(wrap);
    wrap.append(pre, copyButton(pre, COPY_TITLE));
  }
}

/**
 * The entry of the list for the section being read gets aria-current="true":
 * the last section whose heading lies above 40 % of the window height (at the
 * end of the page: the last section whose heading is in the window), checked
 * once per frame while the page scrolls or the window changes its size.
 */
function markCurrentSection(article) {
  const links = new Map([...article.querySelectorAll('.doc-toc a[href^="#"]')]
    .map((a) => [decodeURIComponent(a.getAttribute('href').slice(1)), a]));
  const headings = [...article.querySelectorAll('h2[id]')].filter((el) => links.has(el.id));
  if (!headings.length) return;
  const mark = () => {
    const end = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    const line = window.innerHeight * (end ? 1 : 0.4);
    const current = headings.filter((el) => el.getBoundingClientRect().top <= line).pop();
    for (const [id, a] of links) {
      if (current && id === current.id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
  };
  let pending = false;
  const schedule = () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; mark(); });
  };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  mark();
}

/** Complete the document shown on the page, if there is one. */
export function startDocument() {
  const article = document.querySelector('article.doc');
  if (!article) return;
  addCopyButtons(article);
  markCurrentSection(article);
}
