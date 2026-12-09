// The API page (api/), loaded by main.js after document.js.  The build writes
// its text from docs/api.md with the addresses of the development version
// (api/latest/…) and the placeholder api/<version>/…; here:
//
//   - every example (a link shown as 🔗 to a file below api/) becomes two
//     buttons: one that opens the file and one that copies its address
//     (copy.js);
//   - the list of the versions (api/versions.json) is read and the version the
//     address names (?v=, without it the default one, as on Downloads) is
//     written into every address of the article; the version choice
//     (versionselect.js) sits at the right of the title, and a choice opens
//     the page for that version.  A version that does not exist leaves the
//     addresses as built, with a message above the text; when the list cannot
//     be read, the page stays as built.

import { h, pageHeading } from '../core/dom.js';
import { copyButton } from './copy.js';
import { icon } from './icons.js';
import { query, urlWith } from './route.js';
import { versionSelect } from './versionselect.js';

const COPY_TITLE = 'Copy the address of the example';

/** The text of an example link in docs/api.md. */
const EXAMPLE_MARK = '🔗';

/** The version in an address of the API or of the download files: api/<version>/, api/latest/, data/… */
const VERSIONED = /\b(api|data)\/(?:<version>|latest)\//g;

/** `text` with the version `label` in each of its addresses; other text stays as it is. */
export const withVersion = (text, label) => text.replace(VERSIONED, `$1/${label}/`);

/** An address that names a file below api/ (https://…/api/latest/LT/Si.json). */
const API_FILE = /^[a-z][a-z0-9+.-]*:\/\/[^/]+\/(?:[^?#]*\/)?api\/[^?#]*[^/?#]$/;

/** The links of the article shown as 🔗 to a file below api/: the examples. */
const exampleLinks = (article) => [...article.querySelectorAll('a[href]')]
  .filter((a) => a.textContent.trim() === EXAMPLE_MARK && API_FILE.test(a.getAttribute('href')));

/**
 * The address an example button opens, as its name: shown on hover, read by
 * screen readers, and the text its copy button copies.
 */
function nameExample(a) {
  const address = a.getAttribute('href');
  a.title = `Open ${address}`;
  a.querySelector('.visually-hidden').textContent = address;
}

/**
 * Each example as two buttons: the link, drawn as the link icon, and the
 * button that copies its address.  The cell is marked `example`, its table
 * `addresses` (pages.css).
 */
function drawExamples(article) {
  for (const a of exampleLinks(article)) {
    a.classList.add('icon-button', 'example-link');
    a.replaceChildren(icon('link'), h('span', { class: 'visually-hidden' }));
    nameExample(a);
    a.after(copyButton(a, COPY_TITLE));
    const cell = a.closest('td');
    if (cell) cell.classList.add('example');
    const table = a.closest('table');
    if (table) table.classList.add('addresses');
  }
}

/** The version `label` in the text of every code element, in the target of every link and in the name of every example of the article. */
function writeVersion(article, label) {
  for (const code of article.querySelectorAll('code')) {
    const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = withVersion(node.nodeValue, label);
      if (text !== node.nodeValue) node.nodeValue = text;
    }
  }
  for (const a of article.querySelectorAll('a[href]')) {
    const href = withVersion(a.getAttribute('href'), label);
    if (href !== a.getAttribute('href')) a.setAttribute('href', href);
    if (a.classList.contains('example-link')) nameExample(a);
  }
}

/** Complete the API page: the buttons of the examples at once, the version once the list of the versions is read. */
export async function startApi() {
  const article = document.querySelector('article.doc');
  if (!article) return;
  drawExamples(article);
  let store, model, versions;
  try {
    [store, model] = await Promise.all([import('./store.js'), import('./model.js')]);
    versions = await store.loadVersions();
  } catch {
    return;    // the page as built: it names the version <version>
  }
  const asked = query().get('v');
  const { label, error } = model.resolveVersion(versions, asked);
  const title = article.querySelector('h1');
  if (title) {
    const parent = title.parentNode, next = title.nextSibling;
    parent.insertBefore(pageHeading(title, versionSelect(versions, label, model.versionName)), next);
  }
  if (error) {
    const notice = h('p', { class: 'notice bad' }, `${error} Choose one above.`);
    const body = article.querySelector('.doc-body');
    if (body) body.prepend(notice);
    else article.append(notice);
    return;
  }
  if (asked !== label) history.replaceState(null, '', urlWith({ v: label }));
  writeVersion(article, label);
}
