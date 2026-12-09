// The choice of the data version, shared by the pages that show data (main.js)
// and by the API page (api.js): a select box whose choice opens the current
// page for that version (route.js versionUrl).

import { h } from '../core/dom.js';
import { versionUrl } from './route.js';

/** Keys that move through the list of a select without choosing. */
export const BROWSE_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown']);

/**
 * The choice of the data version, in the head of the page (after a failure:
 * above the message).  A choice opens the page in that version, except while
 * the reader moves through the list with the keys: then Enter or leaving the
 * list does.  Without `label` (a version that does not exist) the box shows
 * "Unknown version".  `versionName`: that of model.js.
 */
export function versionSelect(versions, label, versionName) {
  let browsing = false;
  const open = (e) => {
    browsing = false;
    const chosen = e.target.value;
    e.target.value = label || '';
    if (chosen && chosen !== label) location.href = versionUrl(chosen);
  };
  return h('select', {
    class: 'version-select', 'aria-label': 'Data version', title: 'Version of the data shown',
    onkeydown: (e) => {
      if (BROWSE_KEYS.has(e.key)) browsing = true;
      else if (e.key === 'Enter') open(e);
      else if (e.key === 'Escape') {
        browsing = false;
        e.target.value = label || '';
      }
    },
    onmousedown: () => { browsing = false; },
    onchange: (e) => { if (!browsing) open(e); },
    onblur: (e) => { if (browsing) open(e); },
  },
  label ? null : h('option', { value: '', selected: true, disabled: true }, 'Unknown version'),
  versions.versions.map((v) => h('option', { value: v.label, selected: v.label === label }, versionName(v, { newest: versions.default }))));
}
