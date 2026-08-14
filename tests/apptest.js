/* =================================================================
   tests/apptest.js -- router and i18n regression

   Drives every screen through the real router against the DOM stub
   and asserts nothing throws, nothing renders empty, and no
   placeholder leaks into the page. Then checks LANG parity and that
   every key the app asks for actually exists in both languages.

   Run:  node tests/apptest.js
         FILE=app/oldworld.html node tests/apptest.js
   ================================================================= */
'use strict';

const path = require('path');
const { loadApp, extractScript, makeStorage } = require('./domstub.js');

const APP = process.env.FILE || path.join(__dirname, '..', 'app', 'oldworld.html');

let checks = 0, failures = 0;
const failed = [];

function ok(cond, label) {
  checks++;
  if (!cond) { failures++; failed.push(label); console.log('  FAIL  ' + label); }
}
function eq(actual, expected, label) {
  ok(actual === expected, label + '  (expected ' + JSON.stringify(expected) +
    ', got ' + JSON.stringify(actual) + ')');
}
function section(name) { console.log('\n-- ' + name); }

/* A rendered screen must not leak a placeholder into the page. */
function assertClean(html, label) {
  ok(typeof html === 'string' && html.length > 0, label + ' renders something');
  ok(html.indexOf('undefined') === -1, label + ' has no "undefined" in the output');
  ok(html.indexOf('NaN') === -1, label + ' has no "NaN" in the output');
  ok(html.indexOf('[object Object]') === -1, label + ' has no "[object Object]" in the output');
  ok(html.indexOf('null') === -1, label + ' has no bare "null" in the output');
}

/* ---- 1. boot ---- */
section('boot');

{
  const { env, OW } = loadApp(APP);
  eq(OW.state.screen, 'title', 'boots to the title');
  assertClean(env.__html('app'), 'title');
  ok(env.__html('app').indexOf('OLD WORLD') !== -1, 'the title strike shows the mark');
  ok(!!env.__handlers.click, 'a delegated click handler is bound');
  ok(!!env.__handlers.input, 'a delegated input handler is bound');
  eq(env.document.documentElement.lang, 'en', 'the document language is set on render');
}

/* ---- 2. title -> letter -> menu ---- */
section('intro');

{
  const { env, OW } = loadApp(APP);

  OW.act('goto', 'letter');
  eq(OW.state.screen, 'letter', 'the title leads to the letter');
  ok(env.__pendingTimers() > 0, 'the letter schedules its own reveal');

  const early = env.__html('app');
  ok(early.indexOf('Tryphon') !== -1 || OW.state.letterShown < OW.LETTER.length,
    'the letter starts unrevealed or from the top');

  env.__flushTimers();
  eq(OW.state.letterShown, OW.LETTER.length, 'the reveal completes');
  eq(env.__pendingTimers(), 0, 'the reveal stops scheduling once complete');
  const full = env.__html('app');
  assertClean(full, 'letter');
  ok(full.indexOf('Tryphon') !== -1, 'the letter is signed by Tryphon');
  ok(full.indexOf('Paul') === -1, 'the letter is not from a canonical figure');

  OW.act('goto', 'menu');
  eq(OW.state.screen, 'menu', 'the letter leads to the menu');
  eq(env.__pendingTimers(), 0, 'leaving the letter cancels its timer');
}

/* the skip button jumps the whole letter */
{
  const { env, OW } = loadApp(APP);
  OW.act('goto', 'letter');
  OW.act('letter-all');
  eq(OW.state.letterShown, OW.LETTER.length, 'skip reveals the whole letter');
  eq(env.__pendingTimers(), 0, 'skip cancels the timer');
}

/* with motion off the letter is whole immediately and never schedules */
{
  const { env, OW } = loadApp(APP);
  OW.act('motion', 'off');
  OW.act('goto', 'letter');
  eq(OW.state.letterShown, OW.LETTER.length, 'motion off reveals the letter at once');
  eq(env.__pendingTimers(), 0, 'motion off schedules no reveal');
}

/* ---- 3. every screen renders, in both languages ---- */
section('every screen renders');

const SCREEN_KEYS = ['title', 'letter', 'menu', 'settings', 'about', 'howto',
  'create', 'preview', 'wizard', 'sheet', 'witness', 'result'];

for (const lang of ['en', 'ja']) {
  const { env, OW } = loadApp(APP);
  OW.act('lang', lang);

  /* set up the state each screen needs */
  OW.act('newchar');
  OW.act('pick-template', 'baruch');          /* preview */
  OW.act('take-template', 'baruch');          /* sheet, witness */
  OW.act('city', 'athens');
  OW.act('speak', 'house');                   /* result */
  ok(!!OW.state.result, lang + ': a witness result exists for the result screen');

  for (const k of SCREEN_KEYS) {
    ok(typeof OW.SCREENS[k] === 'function', lang + ': screen "' + k + '" exists');
    let threw = null;
    try { OW.go(k); } catch (e) { threw = e; }
    ok(!threw, lang + ': screen "' + k + '" renders without throwing' +
      (threw ? ' -- ' + threw.message : ''));
    eq(OW.state.screen, k, lang + ': the router landed on "' + k + '"');
    assertClean(env.__html('app'), lang + ': screen "' + k + '"');
  }

  eq(env.document.documentElement.lang, lang, lang + ': document language follows the setting');
}

/* every wizard step renders, in both languages */
section('every wizard step renders');

for (const lang of ['en', 'ja']) {
  const { env, OW } = loadApp(APP);
  OW.act('lang', lang);
  OW.act('newchar');
  OW.act('wizard-start');
  OW.act('set-name', 'Tabitha of Joppa');
  OW.act('set-sex', 'w');
  OW.act('set-origin', 'jew');
  OW.act('set-bg', 'leper');
  const keys = ['INT', 'CHA', 'WIL', 'FIN', 'STR'];
  let guard = 0;
  while (OW.pointsLeft(OW.state.draft.stats) > 0 && guard++ < 300) {
    let moved = false;
    for (const k of keys) {
      const before = OW.state.draft.stats[k];
      OW.act('stat-inc', k);
      if (OW.state.draft.stats[k] !== before) moved = true;
      if (OW.pointsLeft(OW.state.draft.stats) === 0) break;
    }
    if (!moved) break;
  }
  OW.act('prof-toggle', 'scripture');
  OW.act('prof-toggle', 'persuasion');

  for (let step = 0; step < OW.WIZ_STEPS.length; step++) {
    OW.state.wizStep = step;
    let threw = null;
    try { OW.render(); } catch (e) { threw = e; }
    ok(!threw, lang + ': wizard step ' + step + ' renders' + (threw ? ' -- ' + threw.message : ''));
    assertClean(env.__html('app'), lang + ': wizard step ' + step);
  }
}

/* ---- 4. router guards ---- */
section('router guards');

{
  const { env, OW } = loadApp(APP);
  OW.go('no-such-screen');
  eq(OW.state.screen, 'menu', 'an unknown screen falls back to the menu');

  /* screens needing a character bounce to the menu when there is none */
  eq(OW.state.ch, null, 'no character yet');
  OW.go('sheet');
  ok(env.__html('app').indexOf('data-act="newchar"') !== -1,
    'the sheet with no character renders the menu instead');
  OW.go('witness');
  ok(env.__html('app').indexOf('data-act="newchar"') !== -1,
    'witness with no character renders the menu instead');
  OW.go('result');
  ok(env.__html('app').indexOf('data-act="newchar"') !== -1,
    'the result with no character renders the menu instead');

  /* Continue is disabled without a chronicle, and does nothing */
  OW.go('menu');
  const menu = env.__html('app');
  ok(/data-act="continue"[^>]*disabled/.test(menu) || /disabled[^>]*data-act="continue"/.test(menu),
    'Continue is disabled with no chronicle');
  OW.act('continue');
  eq(OW.state.screen, 'menu', 'Continue with no chronicle stays on the menu');
}

/* Continue works once there is a chronicle */
{
  const shared = makeStorage('ok');
  const { OW: A } = loadApp(APP, { storageObject: shared });
  A.act('pick-template', 'nathan');
  A.act('take-template', 'nathan');

  const { env, OW: B } = loadApp(APP, { storageObject: shared });
  B.go('menu');
  ok(!/data-act="continue"[^>]*disabled/.test(env.__html('app')),
    'Continue is enabled with a chronicle');
  B.act('continue');
  eq(B.state.screen, 'sheet', 'Continue reopens the character sheet');
  eq(B.state.ch.name, 'Nathan of Lydda', 'Continue restores the right character');
}

/* ---- 5. settings ---- */
section('settings');

{
  const { env, OW } = loadApp(APP);
  OW.go('settings');

  OW.act('lang', 'ja');
  eq(OW.state.lang, 'ja', 'language switches to ja');
  OW.act('lang', 'xx');
  eq(OW.state.lang, 'ja', 'an unknown language is refused');
  OW.act('lang', 'en');
  eq(OW.state.lang, 'en', 'language switches back to en');

  for (const s of ['slow', 'normal', 'fast']) {
    OW.act('speed', s);
    eq(OW.state.speed, s, 'reading pace ' + s);
  }
  OW.act('speed', 'blink');
  eq(OW.state.speed, 'fast', 'an unknown pace is refused');

  OW.act('motion', 'off');
  eq(OW.state.motion, false, 'motion off');
  ok(env.document.body.classList.contains('no-motion'), 'motion off marks the body');
  OW.act('motion', 'on');
  eq(OW.state.motion, true, 'motion on');
  ok(!env.document.body.classList.contains('no-motion'), 'motion on clears the body mark');

  /* erase is behind a confirmation */
  OW.act('pick-template', 'baruch');
  OW.act('take-template', 'baruch');
  OW.go('settings');
  eq(OW.state.confirmErase, false, 'erase starts unconfirmed');
  OW.act('erase-ask');
  eq(OW.state.confirmErase, true, 'erase asks first');
  ok(env.__html('app').indexOf('data-act="erase-go"') !== -1, 'the confirmation offers a way through');
  OW.act('erase-cancel');
  eq(OW.state.confirmErase, false, 'erase can be cancelled');
  ok(!!OW.state.ch, 'cancelling erase keeps the character');
  OW.act('erase-ask');
  OW.act('erase-go');
  eq(OW.state.ch, null, 'erase drops the character');
  eq(OW.state.screen, 'menu', 'erase returns to the menu');
  ok(!OW.hasSave(), 'erase clears the stored chronicle');
}

/* the blocked-storage banner shows in Settings */
{
  const { env, OW } = loadApp(APP, { storage: 'blocked' });
  OW.go('settings');
  ok(env.__html('app').indexOf('Storage is blocked') !== -1,
    'blocked storage is announced in Settings');
  OW.go('menu');
  ok(env.__html('app').indexOf('Storage is blocked') !== -1,
    'blocked storage is announced on the menu');
}

/* ---- 6. name input is escaped ---- */
section('escaping');

{
  const { env, OW } = loadApp(APP);
  OW.act('newchar');
  OW.act('wizard-start');
  const nasty = '<img src=x onerror="alert(1)">"\'&';
  OW.act('set-name', nasty);
  OW.render();
  const html = env.__html('app');
  ok(html.indexOf('<img src=x') === -1, 'a name cannot inject markup into the wizard');
  ok(html.indexOf('&lt;img') !== -1, 'the name is escaped instead');

  OW.act('set-sex', 'm');
  OW.act('set-origin', 'jew');
  OW.act('set-bg', 'leper');
  const keys = ['INT', 'CHA', 'WIL', 'FIN', 'STR'];
  let guard = 0;
  while (OW.pointsLeft(OW.state.draft.stats) > 0 && guard++ < 300) {
    let moved = false;
    for (const k of keys) {
      const before = OW.state.draft.stats[k];
      OW.act('stat-inc', k);
      if (OW.state.draft.stats[k] !== before) moved = true;
      if (OW.pointsLeft(OW.state.draft.stats) === 0) break;
    }
    if (!moved) break;
  }
  OW.act('prof-toggle', 'scripture');
  OW.act('prof-toggle', 'persuasion');
  OW.state.wizStep = 6;
  OW.act('wizard-finish');
  OW.go('sheet');
  const sheet = env.__html('app');
  ok(sheet.indexOf('<img src=x') === -1, 'a name cannot inject markup into the sheet');
  ok(sheet.indexOf('&lt;img') !== -1, 'the sheet escapes the name');
}

/* ---- 7. witness flow through the router ---- */
section('witness flow');

{
  const { env, OW } = loadApp(APP);
  OW.act('pick-template', 'zoticus');
  OW.act('take-template', 'zoticus');
  OW.go('witness');

  for (const c of OW.CITIES) {
    OW.act('city', c.key);
    eq(OW.state.city, c.key, 'the city switches to ' + c.key);
    const html = env.__html('app');
    assertClean(html, 'witness in ' + c.key);
    ok(html.indexOf(c.note) !== -1, c.key + ' shows its own note');
    /* fit is stated before the player commits */
    ok(html.indexOf('data-act="speak"') !== -1, c.key + ' offers at least one venue');
  }

  /* a blocked venue is shown disabled with its reason, not hidden */
  OW.act('city', 'philippi');
  const ph = env.__html('app');
  ok(ph.indexOf('There is no synagogue in Philippi') !== -1,
    'Philippi states why the synagogue is unavailable');

  /* speaking advances to the result and records the scene */
  OW.act('city', 'athens');
  const before = OW.state.ch.log.length;
  OW.act('speak', 'market');
  eq(OW.state.screen, 'result', 'speaking lands on the result');
  eq(OW.state.ch.log.length, before + 1, 'the scene was recorded');
  assertClean(env.__html('app'), 'result after speaking');

  /* a woman is refused the synagogue through the router too */
  const { OW: W, env: we } = loadApp(APP);
  W.act('newchar');
  W.state.ch = W.makeCharacter({
    name: 'Lydia of Thyatira', sex: 'w', origin: 'gentile', background: 'merchant',
    stats: { STR: 10, FIN: 10, INT: 12, WIL: 12, CHA: 12 }, profs: [], meleeStat: 'STR'
  });
  W.act('city', 'athens');
  W.go('witness');
  ok(we.__html('app').indexOf('reserved to men') !== -1,
    'the synagogue block is stated on the venue card for a woman');
  const logBefore = W.state.ch.log.length;
  W.act('speak', 'synagogue');
  eq(W.state.ch.log.length, logBefore, 'a refused venue records no scene');
  ok(W.state.screen !== 'result', 'a refused venue does not produce a result');
}

/* ---- 8. i18n parity ---- */
section('i18n parity');

{
  const { OW } = loadApp(APP);
  const en = OW.LANG.en, ja = OW.LANG.ja;
  const enKeys = Object.keys(en).sort();
  const jaKeys = Object.keys(ja).sort();

  eq(jaKeys.length, enKeys.length, 'en and ja have the same number of keys');
  console.log('  en = ' + enKeys.length + ' keys, ja = ' + jaKeys.length + ' keys');

  for (const k of enKeys) {
    ok(Object.prototype.hasOwnProperty.call(ja, k), 'ja is missing key "' + k + '"');
  }
  for (const k of jaKeys) {
    ok(Object.prototype.hasOwnProperty.call(en, k), 'en is missing key "' + k + '"');
  }
  for (const k of enKeys) {
    ok(typeof en[k] === 'string' && en[k].length > 0, 'en."' + k + '" is a non-empty string');
  }
  for (const k of jaKeys) {
    ok(typeof ja[k] === 'string' && ja[k].length > 0, 'ja."' + k + '" is a non-empty string');
  }

  /* the stress ladder is addressed by computed key, so check it directly */
  for (const s of ['steady', 'shaken', 'rattled', 'overwhelmed']) {
    ok(!!en[s] && !!ja[s], 'ladder state "' + s + '" is named in both languages');
    ok(!!en[s + 'D'] && !!ja[s + 'D'], 'ladder state "' + s + '" is described in both languages');
  }
  for (const l of ['mastered', 'familiar']) {
    ok(!!en[l] && !!ja[l], 'language level "' + l + '" exists in both languages');
  }
  for (const w of OW.WIZ_STEPS) {
    ok(!!en[w] && !!ja[w], 'wizard step label "' + w + '" exists in both languages');
  }

  /* every literal T('...') in the source must resolve in both languages */
  const src = extractScript(APP);
  const re = /\bT\(\s*'([a-zA-Z0-9_]+)'\s*\)/g;
  let m, asked = 0;
  const seen = Object.create(null);
  while ((m = re.exec(src)) !== null) {
    const key = m[1];
    if (seen[key]) continue;
    seen[key] = true;
    asked++;
    ok(Object.prototype.hasOwnProperty.call(en, key), 'T("' + key + '") resolves in en');
    ok(Object.prototype.hasOwnProperty.call(ja, key), 'T("' + key + '") resolves in ja');
  }
  ok(asked > 40, 'the source asks for a meaningful number of keys (got ' + asked + ')');
  console.log('  ' + asked + ' distinct literal T() keys, all resolved');

  /* bilingual data names */
  for (const list of [OW.STATS, OW.SKILLS, OW.BACKGROUNDS, OW.VENUES, OW.CITIES, OW.WEALTH]) {
    for (const item of list) {
      ok(typeof item.en === 'string' && item.en.length > 0, 'data name has en: ' + item.key);
      ok(typeof item.ja === 'string' && item.ja.length > 0, 'data name has ja: ' + item.key);
    }
  }
  for (const k of Object.keys(OW.LANGUAGES)) {
    ok(!!OW.LANGUAGES[k].en && !!OW.LANGUAGES[k].ja, 'language name ' + k + ' is bilingual');
  }
}

/* ---------------------------------------------------------------- */

console.log('\n' + '='.repeat(56));
console.log(failures === 0
  ? 'PASS  ' + checks + ' checks, 0 failures'
  : 'FAIL  ' + checks + ' checks, ' + failures + ' failures');
if (failures) {
  console.log('\nfailed:');
  for (const f of failed.slice(0, 40)) console.log('  - ' + f);
  if (failed.length > 40) console.log('  ... and ' + (failed.length - 40) + ' more');
}
console.log('TESTS DONE');
process.exit(failures === 0 ? 0 : 1);
