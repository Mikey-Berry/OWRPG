/* =================================================================
   tests/domstub.js

   Hand-rolled DOM stub plus a loader that boots the real inline
   script from app/oldworld.html inside a Node vm context.

   This is deliberately not jsdom. When a harness crashes on a DOM
   feature, the fix is to extend this stub -- not to change the game.

   The app is written so that rendering only ever assigns a built HTML
   string to #app and never queries into what it just wrote, so the
   stub does not need a parser. Interaction is driven by calling
   OW.act(name, arg) directly, which is the same function the real
   delegated click handler calls.
   ================================================================= */
'use strict';

const fs = require('fs');
const vm = require('vm');

/* ---- element ---- */

function makeEl(id) {
  const attrs = Object.create(null);
  const classes = Object.create(null);
  return {
    id: id || null,
    innerHTML: '',
    textContent: '',
    value: '',
    lang: '',
    className: '',
    style: {},
    _focused: false,
    _selection: null,
    classList: {
      add(c) { classes[c] = true; },
      remove(c) { delete classes[c]; },
      contains(c) { return !!classes[c]; },
      toggle(c, on) {
        const want = on === undefined ? !classes[c] : !!on;
        if (want) classes[c] = true; else delete classes[c];
        return want;
      },
      _all() { return Object.keys(classes); }
    },
    getAttribute(n) { return attrs[n] === undefined ? null : attrs[n]; },
    setAttribute(n, v) { attrs[n] = String(v); },
    removeAttribute(n) { delete attrs[n]; },
    addEventListener() {},
    removeEventListener() {},
    appendChild(c) { return c; },
    focus() { this._focused = true; },
    blur() { this._focused = false; },
    setSelectionRange(a, b) { this._selection = [a, b]; },
    closest() { return null; },
    querySelector() { return null; },
    querySelectorAll() { return []; }
  };
}

/* ---- storage ---- */

function makeStorage(mode) {
  if (mode === 'blocked') {
    return {
      getItem() { throw new Error('storage blocked'); },
      setItem() { throw new Error('storage blocked'); },
      removeItem() { throw new Error('storage blocked'); }
    };
  }
  const map = Object.create(null);
  return {
    getItem(k) { return Object.prototype.hasOwnProperty.call(map, k) ? map[k] : null; },
    setItem(k, v) { map[k] = String(v); },
    removeItem(k) { delete map[k]; },
    _dump() { return Object.assign({}, map); },
    _mode: mode || 'ok'
  };
}

/* ---- environment ---- */

/* opts.storage: 'ok' (default) | 'blocked'
   opts.storageObject: reuse an existing stub storage, for save/load
                       round-trips across two separate boots. */
function makeEnv(opts) {
  opts = opts || {};
  const els = Object.create(null);
  const handlers = Object.create(null);
  let timers = [];
  let nextTimerId = 1;

  const document = {
    body: makeEl('body'),
    documentElement: makeEl('html'),
    getElementById(id) {
      return els[id] || (els[id] = makeEl(id));
    },
    createElement() { return makeEl(null); },
    addEventListener(type, fn) {
      (handlers[type] || (handlers[type] = [])).push(fn);
    },
    removeEventListener() {},
    querySelector() { return null; },
    querySelectorAll() { return []; }
  };

  const storage = opts.storageObject || makeStorage(opts.storage);

  const env = {
    document,
    localStorage: storage,
    console,
    setTimeout(fn, ms) {
      const id = nextTimerId++;
      timers.push({ id, fn, ms });
      return id;
    },
    clearTimeout(id) { timers = timers.filter(t => t.id !== id); },
    setInterval() { return 0; },
    clearInterval() {},

    /* ---- harness handles, not part of the app's surface ---- */
    __els: els,
    __handlers: handlers,
    __storage: storage,
    __pendingTimers() { return timers.length; },
    /* Run queued timer callbacks. Callbacks may re-schedule (the letter
       typewriter does), so this drains iteratively with a hard cap. */
    __flushTimers(max) {
      let ran = 0;
      const cap = max === undefined ? 10000 : max;
      while (timers.length && ran < cap) {
        const t = timers.shift();
        ran++;
        t.fn();
      }
      return ran;
    },
    __html(id) { return (els[id] || makeEl(id)).innerHTML; }
  };

  env.window = env;
  env.globalThis = env;
  return env;
}

/* ---- loader ---- */

/* Pull the last inline <script> out of the single-file app. Mirrors
   the extraction in tests/x.sh -- if one changes, change both. */
function extractScript(htmlPath) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  let m, last = null;
  while ((m = re.exec(html)) !== null) last = m[1];
  if (last === null) throw new Error('no inline <script> found in ' + htmlPath);
  return last;
}

/* Boots the app. Returns { env, OW }. The app calls boot() on load, so
   by the time this returns the title screen has already rendered. */
function loadApp(htmlPath, opts) {
  const src = extractScript(htmlPath);
  const env = makeEnv(opts);
  vm.createContext(env);
  try {
    vm.runInContext(src, env, { filename: htmlPath + '#inline', displayErrors: true });
  } catch (e) {
    throw new Error('app threw while booting: ' + (e && e.stack ? e.stack : e));
  }
  if (!env.OW) throw new Error('app did not export OW');
  return { env, OW: env.OW };
}

module.exports = { makeEl, makeStorage, makeEnv, extractScript, loadApp };
