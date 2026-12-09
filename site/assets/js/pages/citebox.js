// The citation boxes (Home, Downloads, an entry): one for the project paper and
// one for the version of the database, one below the other, each with the style
// (Physical Review or BibTeX) above a text that cannot be edited, with the copy
// button of copy.js in its top right corner; long lines wrap, and the box is as
// high as its text (no scroll bars).

import { h, card, segSwitch } from '../core/dom.js';
import { copyButton, selectText } from './copy.js';
import { paperCitations, dataCitations } from '../core/cite.js';
import { pageUrl, explorerPermalink } from './route.js';

const STYLES = ['APS', 'BibTeX'];
const STYLE_TITLES = { APS: 'The style of Physical Review (APS)', BibTeX: 'BibTeX, for LaTeX' };
const COPY_TITLE = 'Copy the citation';

/**
 * @param title    heading of the box
 * @param formats  { APS: text, BibTeX: text }
 */
function citeBox({ title, formats }) {
  let style = STYLES[0];
  const text = h('pre', { class: 'cite-text', tabindex: 0, role: 'textbox', 'aria-readonly': 'true' });
  const styles = segSwitch(`Citation style: ${title}`, STYLES.map((s) => ({ value: s, text: s, title: STYLE_TITLES[s] })), style,
    (s) => { style = s; draw(); });
  const copy = copyButton(text, COPY_TITLE);

  function draw() {
    text.textContent = formats[style];
    text.setAttribute('aria-label', `${title}, ${style}`);
  }

  // a click in the text selects all of it
  text.addEventListener('focus', () => selectText(text));

  draw();
  return card({ title: h('h3', null, title), controls: styles }, h('div', { class: 'card-body' }, h('div', { class: 'cite-wrap' }, text, copy)));
}

/**
 * The two boxes, one below the other: the project paper (config.paper) and the
 * database in the version `version` (model.js; null: the paper alone), with
 * the address `url` that shows that version (or one entry of it).
 */
export function citeBoxes(config, version, url, datasetId) {
  const paper = paperCitations(config.paper);
  return h('div', { class: 'cite-grid' },
    paper ? citeBox({ title: 'Project paper', formats: paper }) : null,
    version ? citeBox({ title: 'Database', formats: dataCitations(config.data, { ...version.manifest, label: version.label }, url, datasetId) }) : null);
}

/**
 * "How to cite", the same on every page (Home, Downloads): one line, then the
 * boxes for the paper and for the version shown (null: the paper alone).
 */
export function citeSection(config, version, { id = null } = {}) {
  return h('section', { class: 'cite-section', id },
    h('h2', null, 'How to cite'),
    h('p', null, version
      ? 'Please cite both, and the original reference of each value you use (given with every data entry). '
      : 'Load a data version to see its database citation. ',
      'Stable versions never change: ', h('a', { href: pageUrl('docs/versions') }, 'Versions and citing'), '.'),
    citeBoxes(config, version, version ? explorerPermalink(version.label) : ''));
}
