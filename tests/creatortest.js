/* =================================================================
   tests/creatortest.js -- rules layer

   Point-buy law, stress ladder, skill totals, the fit table, venue
   gating, the seven-step wizard, save/load symmetry, and a Monte
   Carlo over witness() checking invariants.

   Run:  node tests/creatortest.js
   Run it three times. RNG flakiness is real.
   ================================================================= */
'use strict';

const path = require('path');
const { loadApp, makeStorage } = require('./domstub.js');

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

/* ---------------------------------------------------------------- */

const { OW } = loadApp(APP);

/* ---- 1. point-buy law ---- */
section('point buy');

const CURVE = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
for (const v of Object.keys(CURVE)) {
  eq(OW.statCost(Number(v)), CURVE[v], 'cost curve ' + v);
}
eq(OW.POINT_POOL, 27, 'pool is 27');
eq(OW.STAT_MIN, 8, 'floor is 8');
eq(OW.STAT_MAX, 15, 'ceiling is 15');
eq(OW.pointsSpent(OW.baseStats()), 0, 'all-8 spends nothing');
ok(!OW.statsLegal(OW.baseStats()), 'all-8 is not legal (27 must be spent)');

for (const s of [8, 9, 10, 11, 12, 13, 14, 15]) {
  eq(OW.mod(s), Math.floor((s - 10) / 2), 'mod ' + s);
}

/* ---- 2. pre-built characters ---- */
section('pre-built characters');

eq(OW.TEMPLATES.length, 3, 'three templates');
for (const t of OW.TEMPLATES) {
  const ch = OW.fromTemplate(t.key);
  ok(!!ch, t.key + ' builds');

  eq(OW.pointsSpent(ch.stats), 27, t.key + ' spends exactly 27');
  ok(OW.statsLegal(ch.stats), t.key + ' is point-buy legal');
  for (const st of OW.STATS) {
    const v = ch.stats[st.key];
    ok(v >= 8 && v <= 15, t.key + ' ' + st.key + ' within 8-15 (got ' + v + ')');
  }

  eq(ch.profs.length, 4, t.key + ' has 4 proficiencies');
  const seen = {};
  for (const p of ch.profs) {
    ok(!seen[p], t.key + ' proficiency ' + p + ' is not duplicated');
    seen[p] = true;
    ok(!!OW.byKey(OW.SKILLS, p), t.key + ' proficiency ' + p + ' is a real skill');
    const stat = OW.skillStat(ch, p);
    eq(OW.skillTotal(ch, p), OW.mod(ch.stats[stat]) + 2,
      t.key + ' ' + p + ' resolves to mod+2');
  }

  const bg = OW.byKey(OW.BACKGROUNDS, ch.background);
  for (const g of bg.grants) {
    ok(ch.profs.indexOf(g) !== -1, t.key + ' carries background grant ' + g);
  }

  eq(OW.stressMax(ch), 6 + OW.mod(ch.stats.WIL), t.key + ' stressMax = 6 + WIL mod');
  ok(ch.meleeStat === 'STR' || ch.meleeStat === 'FIN', t.key + ' melee assigned to STR or FIN');
  eq(OW.skillTotal(ch, 'melee'),
    OW.mod(ch.stats[ch.meleeStat]) + (OW.isProf(ch, 'melee') ? 2 : 0),
    t.key + ' melee resolves through its assigned stat');
}

/* Non-proficient skills get no bonus. */
{
  const b = OW.fromTemplate('baruch');
  ok(!OW.isProf(b, 'deception'), 'baruch is not proficient in deception');
  eq(OW.skillTotal(b, 'deception'), OW.mod(b.stats.CHA), 'non-proficient skill is bare mod');
}

/* ---- 3. skill tree shape ---- */
section('skill tree');

eq(OW.SKILLS.length, 20, 'twenty skills');
eq(OW.PROF_BONUS, 2, 'proficiency is +2');
{
  const perStat = { STR: 0, FIN: 0, INT: 0, WIL: 0, CHA: 0 };
  let floating = 0;
  for (const s of OW.SKILLS) {
    if (s.stat === null) floating++;
    else perStat[s.stat]++;
  }
  eq(perStat.STR, 4, 'STR has 4 fixed skills');
  eq(perStat.FIN, 4, 'FIN has 4 fixed skills');
  eq(perStat.INT, 4, 'INT has 4 fixed skills');
  eq(perStat.WIL, 3, 'WIL has 3 fixed skills');
  eq(perStat.CHA, 4, 'CHA has 4 fixed skills');
  eq(floating, 1, 'exactly one floating skill (Melee)');
  eq(OW.byKey(OW.SKILLS, 'melee').stat, null, 'Melee has no fixed stat');
}
for (const k of ['scripture', 'craft', 'faith', 'resolve', 'insight', 'persuasion', 'investigation', 'endurance']) {
  ok(!!OW.byKey(OW.SKILLS, k), 'skill ' + k + ' exists');
}
ok(!OW.byKey(OW.SKILLS, 'lore'), 'Lore was renamed away');
ok(!OW.byKey(OW.SKILLS, 'tinkering'), 'Tinkering was renamed away');
ok(!OW.byKey(OW.SKILLS, 'marksmanship'), 'Marksmanship stays dropped');

/* ---- 4. stress ladder ---- */
section('stress ladder');
{
  const ch = OW.fromTemplate('nathan');       /* WIL 14 -> mod +2 -> max 8 */
  eq(OW.stressMax(ch), 8, 'nathan stressMax is 8');
  const expect = [
    [0, 'steady'], [4, 'steady'], [5, 'steady'],
    [6, 'shaken'], [7, 'rattled'], [8, 'overwhelmed']
  ];
  for (const [s, want] of expect) {
    ch.stress = s;
    eq(OW.stressState(ch).key, want, 'stress ' + s + ' of 8 is ' + want);
  }
  ch.stress = 8;
  ok(OW.stressState(ch).mustStepBack, 'overwhelmed must step back');
  ch.stress = 7;
  ok(!OW.stressState(ch).mustStepBack, 'rattled need not step back');
  eq(OW.stressState(ch).critOn, 3, 'rattled crit-fails on 1-3');
  ch.stress = 6;
  eq(OW.stressState(ch).critOn, 2, 'shaken crit-fails on 1-2');
  ch.stress = 0;
  eq(OW.stressState(ch).critOn, 1, 'steady crit-fails on 1 only');
}

/* ---- 5. the fit table ---- */
section('fit table');

function synth(o) {
  return OW.makeCharacter({
    name: o.name || 'Test', sex: o.sex, origin: o.origin, background: o.background,
    stats: { STR: 10, FIN: 10, INT: 12, WIL: 12, CHA: 12 },
    profs: [], meleeStat: 'STR'
  });
}
const cityOf = k => OW.byKey(OW.CITIES, k);

{
  const jewMan = synth({ sex: 'm', origin: 'jew', background: 'leper' });
  const gentMan = synth({ sex: 'm', origin: 'gentile', background: 'merchant' });
  const phar = synth({ sex: 'm', origin: 'jew', background: 'pharisee' });
  const athens = cityOf('athens');

  eq(OW.fitFor(jewMan, 'synagogue', athens), 2, 'synagogue, Jewish is +2');
  eq(OW.fitFor(gentMan, 'synagogue', athens), -4, 'synagogue, Gentile is -4');
  eq(OW.fitFor(phar, 'synagogue', athens), 4, 'synagogue, Jewish Former Pharisee is +2 +2');
  ok(OW.fitFor(gentMan, 'synagogue', athens) < OW.fitFor(jewMan, 'synagogue', athens),
    'a Gentile fits the synagogue worse than a Jew');

  /* market scales with the city, and a woman out-fits a man there */
  const woman = synth({ sex: 'w', origin: 'gentile', background: 'merchant' });
  const man = synth({ sex: 'm', origin: 'gentile', background: 'merchant' });
  for (const ck of ['iconium', 'corinth', 'philippi', 'athens']) {
    const c = cityOf(ck);
    eq(OW.fitFor(man, 'market', c), c.market, 'market fit for a man in ' + ck + ' is market strength');
    eq(OW.fitFor(woman, 'market', c), c.market + 2, 'market fit for a woman in ' + ck + ' adds +2');
    ok(OW.fitFor(woman, 'market', c) > OW.fitFor(man, 'market', c),
      'a woman out-fits a man in the ' + ck + ' market');
  }

  /* riverside: +2 for a woman */
  const philippi = cityOf('philippi');
  eq(OW.fitFor(man, 'riverside', philippi), 0, 'riverside is neutral for a man');
  eq(OW.fitFor(woman, 'riverside', philippi), 2, 'riverside is +2 for a woman');
  ok(OW.fitFor(woman, 'riverside', philippi) > OW.fitFor(man, 'riverside', philippi),
    'a woman out-fits a man at the riverside');

  /* porch, workshop, leper penalties */
  eq(OW.fitFor(gentMan, 'porch', athens), 1, 'porch is +1 for a Gentile');
  eq(OW.fitFor(jewMan, 'porch', athens), 0, 'porch is neutral for a Jew');
  eq(OW.fitFor(man, 'workshop', cityOf('corinth')), 2, 'workshop is +2 for a merchant');
  const leper = synth({ sex: 'm', origin: 'jew', background: 'leper' });
  eq(OW.fitFor(leper, 'house', athens), -2, 'house to house is -2 for a leper');
  eq(OW.fitFor(leper, 'market', athens), athens.market - 2, 'market is -2 for a leper');

  /* the plain-language reasons ARE the modifier */
  for (const ch of [jewMan, gentMan, phar, woman, man, leper]) {
    for (const v of OW.VENUES) {
      for (const c of OW.CITIES) {
        const reasons = OW.fitReasons(ch, v.key, c);
        const sum = reasons.reduce((a, r) => a + r.val, 0);
        eq(sum, OW.fitFor(ch, v.key, c),
          'stated reasons sum to the applied fit (' + v.key + '/' + c.key + ')');
        for (const r of reasons) {
          ok(typeof r.text === 'string' && r.text.length > 0,
            'each fit reason carries plain language (' + v.key + ')');
        }
      }
    }
  }
}

/* ---- 6. venue gating ---- */
section('venue gating');

{
  const woman = synth({ sex: 'w', origin: 'jew', background: 'merchant' });
  const man = synth({ sex: 'm', origin: 'jew', background: 'merchant' });

  for (const c of OW.CITIES) {
    const av = OW.venueAvailable(woman, 'synagogue', c);
    ok(!av.ok, 'no woman opens the synagogue in ' + c.key);
    ok(typeof av.reason === 'string' && av.reason.length > 0,
      'the synagogue block in ' + c.key + ' carries a stated reason');

    /* and witness() refuses rather than rolling it */
    const res = OW.witness(woman, 'synagogue', c.key);
    ok(res.blocked === true, 'witness() refuses the synagogue for a woman in ' + c.key);
    ok(!!res.reason, 'the refusal in ' + c.key + ' carries a reason');
    ok(res.hearing === undefined && res.hearers === undefined,
      'a blocked venue produces no rolls in ' + c.key);
  }

  /* city facilities gate the rest */
  const table = {
    iconium:  { synagogue: true,  market: true, house: true, riverside: false, porch: false, workshop: false },
    corinth:  { synagogue: true,  market: true, house: true, riverside: false, porch: false, workshop: true },
    philippi: { synagogue: false, market: true, house: true, riverside: true,  porch: false, workshop: true },
    athens:   { synagogue: true,  market: true, house: true, riverside: false, porch: true,  workshop: false }
  };
  for (const ck of Object.keys(table)) {
    const c = cityOf(ck);
    for (const vk of Object.keys(table[ck])) {
      const av = OW.venueAvailable(man, vk, c);
      eq(av.ok, table[ck][vk], ck + ' / ' + vk + ' availability');
      if (!av.ok) ok(!!av.reason, ck + ' / ' + vk + ' block states a reason');
    }
  }
  ok(!OW.venueAvailable(man, 'synagogue', cityOf('philippi')).ok,
    'Philippi has no synagogue for anyone');
  ok(OW.venueAvailable(woman, 'riverside', cityOf('philippi')).ok,
    'the riverside is open to a woman in Philippi');
}

/* ---- 7. the wizard ---- */
section('seven-step wizard');

{
  const { OW: W } = loadApp(APP);
  const d = () => W.state.draft;

  W.act('newchar');
  eq(W.state.screen, 'create', 'newchar lands on the path choice');
  W.act('wizard-start');
  eq(W.state.screen, 'wizard', 'wizard starts');
  eq(W.state.wizStep, 0, 'wizard starts at step 0');
  eq(W.WIZ_STEPS.length, 7, 'seven steps');

  /* step 0 -- name */
  ok(!!W.wizBlocker(), 'step 0 blocks with no name');
  W.act('wizard-next');
  eq(W.state.wizStep, 0, 'step 0 refuses to advance with no name');
  W.act('set-name', '   ');
  ok(!!W.wizBlocker(), 'whitespace is not a name');
  W.act('set-name', 'Tabitha of Joppa');
  ok(!W.wizBlocker(), 'step 0 clears with a name');
  W.act('wizard-next');
  eq(W.state.wizStep, 1, 'advanced to step 1');

  /* step 1 -- sex */
  ok(!!W.wizBlocker(), 'step 1 blocks with no sex');
  W.act('wizard-next');
  eq(W.state.wizStep, 1, 'step 1 refuses to advance');
  W.act('set-sex', 'w');
  W.act('wizard-next');
  eq(W.state.wizStep, 2, 'advanced to step 2');

  /* step 2 -- origin */
  ok(!!W.wizBlocker(), 'step 2 blocks with no origin');
  W.act('wizard-next');
  eq(W.state.wizStep, 2, 'step 2 refuses to advance');
  W.act('set-origin', 'gentile');
  W.act('wizard-next');
  eq(W.state.wizStep, 3, 'advanced to step 3');

  /* step 3 -- background, and the origin lock */
  ok(!!W.wizBlocker(), 'step 3 blocks with no background');
  W.act('set-bg', 'pharisee');
  eq(d().background, null, 'a Gentile cannot take Former Pharisee');
  ok(!!W.wizBlocker(), 'step 3 still blocked after the refused pick');
  W.act('set-bg', 'merchant');
  eq(d().background, 'merchant', 'merchant is selectable');
  W.act('wizard-next');
  eq(W.state.wizStep, 4, 'advanced to step 4');

  /* step 4 -- points */
  ok(!!W.wizBlocker(), 'step 4 blocks before the points are spent');
  W.act('wizard-next');
  eq(W.state.wizStep, 4, 'step 4 refuses to advance');
  W.act('stat-dec', 'STR');
  eq(d().stats.STR, 8, 'a stat cannot go below 8');
  const keys = ['INT', 'CHA', 'WIL', 'FIN', 'STR'];
  let guard = 0;
  while (W.pointsLeft(d().stats) > 0 && guard++ < 300) {
    let moved = false;
    for (const k of keys) {
      const before = d().stats[k];
      W.act('stat-inc', k);
      if (d().stats[k] !== before) moved = true;
      if (W.pointsLeft(d().stats) === 0) break;
    }
    if (!moved) break;
  }
  eq(W.pointsLeft(d().stats), 0, 'the wizard can spend the pool to exactly zero');
  ok(W.statsLegal(d().stats), 'the spent stats are point-buy legal');
  for (const st of W.STATS) {
    const v = d().stats[st.key];
    ok(v >= 8 && v <= 15, 'wizard ' + st.key + ' stays within 8-15');
  }
  /* overspend is refused */
  const beforeOver = JSON.stringify(d().stats);
  for (const k of keys) W.act('stat-inc', k);
  eq(JSON.stringify(d().stats), beforeOver, 'no stat rises past the pool');
  W.act('wizard-next');
  eq(W.state.wizStep, 5, 'advanced to step 5');

  /* step 5 -- skills */
  ok(!!W.wizBlocker(), 'step 5 blocks before two proficiencies are chosen');
  W.act('prof-toggle', 'persuasion');   /* granted by merchant -- must be refused */
  eq(d().freeProfs.indexOf('persuasion'), -1, 'a granted skill cannot be spent as a free pick');
  W.act('prof-toggle', 'scripture');
  eq(d().freeProfs.length, 1, 'one free pick taken');
  ok(!!W.wizBlocker(), 'step 5 still blocked at one pick');
  W.act('prof-toggle', 'resolve');
  eq(d().freeProfs.length, 2, 'two free picks taken');
  W.act('prof-toggle', 'stealth');
  eq(d().freeProfs.length, 2, 'a third pick is refused');
  W.act('prof-toggle', 'resolve');
  eq(d().freeProfs.length, 1, 'toggling off releases a pick');
  W.act('prof-toggle', 'resolve');
  W.act('melee', 'FIN');
  eq(d().meleeStat, 'FIN', 'melee reassigns to FIN');
  W.act('melee', 'INT');
  eq(d().meleeStat, 'FIN', 'melee refuses a stat that is not STR or FIN');
  ok(!W.wizBlocker(), 'step 5 clears');
  W.act('wizard-next');
  eq(W.state.wizStep, 6, 'advanced to step 6');

  /* step 6 -- finish */
  eq(W.wizBlocker(), null, 'review does not block');
  W.act('wizard-finish');
  eq(W.state.screen, 'sheet', 'finishing lands on the character sheet');
  const ch = W.state.ch;
  ok(!!ch, 'the wizard emitted a character');
  eq(ch.name, 'Tabitha of Joppa', 'name carried through');
  eq(ch.sex, 'w', 'sex carried through');
  eq(ch.origin, 'gentile', 'origin carried through');
  eq(ch.background, 'merchant', 'background carried through');
  eq(W.pointsSpent(ch.stats), 27, 'the emitted character spends exactly 27');
  ok(W.statsLegal(ch.stats), 'the emitted character is point-buy legal');
  eq(ch.profs.length, 4, 'the emitted character has 4 proficiencies (2 granted + 2 chosen)');
  ok(ch.profs.indexOf('persuasion') !== -1 && ch.profs.indexOf('insight') !== -1,
    'background grants are present on the emitted character');
  eq(ch.stress, 0, 'a new character starts at zero stress');
  eq(ch.log.length, 0, 'a new character has an empty chronicle');

  /* changing origin invalidates a locked background */
  const { OW: W2 } = loadApp(APP);
  W2.act('newchar'); W2.act('wizard-start');
  W2.act('set-name', 'Nathan'); W2.act('wizard-next');
  W2.act('set-sex', 'm'); W2.act('wizard-next');
  W2.act('set-origin', 'jew'); W2.act('wizard-next');
  W2.act('set-bg', 'pharisee');
  eq(W2.state.draft.background, 'pharisee', 'a Jew can take Former Pharisee');
  W2.act('wizard-back');
  W2.act('set-origin', 'gentile');
  eq(W2.state.draft.background, null, 'switching to Gentile drops the locked background');
}

/* ---- 8. save / load symmetry ---- */
section('save and load');

{
  const shared = makeStorage('ok');
  const { OW: A } = loadApp(APP, { storageObject: shared });

  ok(!A.hasSave(), 'no save before anything is written');
  A.act('lang', 'ja');
  ok(!A.hasSave(), 'settings alone do not count as a chronicle');

  A.act('pick-template', 'zoticus');
  A.act('take-template', 'zoticus');
  const before = A.state.ch;
  ok(A.hasSave(), 'a character makes Continue available');

  /* put some wear on it so the round-trip has something to lose */
  before.stress = 3;
  before.log.push({ city: 'corinth', venue: 'market', hearers: 2, heat: 1 });
  A.act('city', 'philippi');
  A.save();

  const { OW: B } = loadApp(APP, { storageObject: shared });
  const after = B.state.ch;
  ok(!!after, 'the character came back');
  eq(after.name, before.name, 'name round-trips');
  eq(after.sex, before.sex, 'sex round-trips');
  eq(after.origin, before.origin, 'origin round-trips');
  eq(after.background, before.background, 'background round-trips');
  eq(after.meleeStat, before.meleeStat, 'melee assignment round-trips');
  eq(after.template, before.template, 'template key round-trips');
  eq(after.stress, 3, 'stress round-trips');
  eq(JSON.stringify(after.stats), JSON.stringify(before.stats), 'stats round-trip');
  eq(JSON.stringify(after.profs), JSON.stringify(before.profs), 'proficiencies round-trip');
  eq(JSON.stringify(after.langs), JSON.stringify(before.langs), 'languages round-trip');
  eq(JSON.stringify(after.log), JSON.stringify(before.log), 'the chronicle round-trips');
  eq(B.state.lang, 'ja', 'language setting round-trips');
  eq(B.state.city, 'philippi', 'current city round-trips');

  /* every stat and prof survives, so skill totals must match */
  for (const p of before.profs) {
    eq(B.skillTotal(after, p), A.skillTotal(before, p), 'skill total for ' + p + ' survives the round trip');
  }

  B.eraseAll();
  ok(!B.hasSave(), 'erase clears the chronicle');
  eq(B.state.ch, null, 'erase drops the character from memory');
}

/* ---- 9. blocked storage falls back instead of throwing ---- */
section('blocked storage');

{
  const { OW: C } = loadApp(APP, { storage: 'blocked' });
  eq(C.state.storageOK, false, 'blocked storage is detected');
  C.act('pick-template', 'baruch');
  C.act('take-template', 'baruch');
  ok(!!C.state.ch, 'a character can still be made with storage blocked');
  eq(C.state.screen, 'sheet', 'and the sheet still renders');
  C.act('speak', 'house');
  ok(C.state.ch.stress > 0, 'and witness still resolves in memory');
}

/* ---- 10. languages ---- */
section('languages');

{
  const jew = synth({ sex: 'm', origin: 'jew', background: 'leper' });
  const gent = synth({ sex: 'm', origin: 'gentile', background: 'merchant' });
  const jl = OW.langsFor(jew), gl = OW.langsFor(gent);
  eq(jl.length, 2, 'a Jewish character derives two languages');
  eq(jl[0].k, 'aramaic', 'Aramaic first for a Jew');
  eq(jl[0].level, 'mastered', 'Aramaic is mastered');
  eq(jl[1].k, 'hebrew', 'Hebrew second for a Jew');
  eq(jl[1].level, 'familiar', 'Hebrew is familiar');
  eq(gl.length, 1, 'a Gentile derives one language');
  eq(gl[0].k, 'greek', 'Koine Greek for a Gentile');
  eq(gl[0].level, 'mastered', 'Koine Greek is mastered');

  const z = OW.fromTemplate('zoticus');
  ok(OW.langsFor(z).length === 3, 'a template overrides the derived language set');
  for (const l of OW.langsFor(z)) {
    ok(!!OW.LANGUAGES[l.k], 'template language ' + l.k + ' is a real language');
  }
}

/* ---- 11. witness Monte Carlo ---- */
section('witness monte carlo');

{
  const cast = [
    OW.fromTemplate('baruch'),
    OW.fromTemplate('zoticus'),
    OW.fromTemplate('nathan'),
    synth({ name: 'Lydia', sex: 'w', origin: 'gentile', background: 'merchant' }),
    synth({ name: 'Shiphrah', sex: 'w', origin: 'jew', background: 'leper' }),
    synth({ name: 'Eirene', sex: 'w', origin: 'gentile', background: 'leper' })
  ];

  /* 6 characters x 4 cities x 6 venues = 144 attempts per iteration,
     of which 81 resolve; 67 iterations clears the 5,400 resolutions
     the founding session's suite ran. */
  const ITER = 67;
  let attempts = 0, resolved = 0, blocked = 0, nan = 0, badRoll = 0;
  let hearerBand = [0, 0, 0, 0], heatBand = [0, 0, 0, 0], stressBand = {};
  let synagogueHeat3 = 0, synagogueTop = 0;

  const rollsOf = r => [r.hearing, r.substance, r.fruit, r.exposure].filter(Boolean);

  for (let i = 0; i < ITER; i++) {
    for (const ch of cast) {
      for (const c of OW.CITIES) {
        for (const v of OW.VENUES) {
          attempts++;
          const res = OW.witness(ch, v.key, c.key);

          if (res.blocked) {
            blocked++;
            ok(typeof res.reason === 'string' && res.reason.length > 0,
              'every block states a reason');
            continue;
          }
          resolved++;

          if (res.hearers < 0 || res.hearers > 3) {
            ok(false, 'hearers out of range: ' + res.hearers); }
          if (res.heat < 0 || res.heat > 3) {
            ok(false, 'heat out of range: ' + res.heat); }
          if (res.stress < 1 || res.stress > 2) {
            ok(false, 'stress out of range: ' + res.stress); }

          /* exactly one consequence roll, never both, never neither */
          const bothLanded = res.hearing.ok && res.substance.ok;
          if (bothLanded && (!res.fruit || res.exposure)) {
            ok(false, 'both landed must roll Fruit and only Fruit'); }
          if (!bothLanded && (!res.exposure || res.fruit)) {
            ok(false, 'a failure must roll Exposure and only Exposure'); }

          /* Substance always costs one Stress; a failed Exposure costs a second */
          const wantStress = (res.exposure && !res.exposure.ok) ? 2 : 1;
          if (res.stress !== wantStress) {
            ok(false, 'stress cost should be ' + wantStress + ', got ' + res.stress); }

          /* hearers only ever come from a landed scene */
          if (!bothLanded && res.hearers !== 0) {
            ok(false, 'a failed scene produced hearers'); }
          if (bothLanded && res.hearers < 1) {
            ok(false, 'a landed scene produced no hearers'); }
          if (res.hearers > v.ceiling) {
            ok(false, 'hearers exceeded the ' + v.key + ' ceiling'); }

          for (const r of rollsOf(res)) {
            if (!Number.isFinite(r.dc)) nan++;
            if (!Number.isFinite(r.total)) nan++;
            if (!Number.isFinite(r.bonus)) nan++;
            if (!(r.roll >= 1 && r.roll <= 20)) badRoll++;
            if (r.ok !== (r.total >= r.dc)) {
              ok(false, 'a roll disagreed with its own DC'); }
          }
          if (!Number.isFinite(res.fit)) nan++;

          hearerBand[res.hearers]++;
          heatBand[res.heat]++;
          stressBand[res.stress] = (stressBand[res.stress] || 0) + 1;
          if (v.key === 'synagogue') {
            if (res.heat === 3) synagogueHeat3++;
            if (res.hearers === 3) synagogueTop++;
          }
        }
      }
    }
  }

  eq(nan, 0, 'no NaN in any DC, bonus, total or fit');
  eq(badRoll, 0, 'every d20 landed within 1-20');
  ok(resolved > 0, 'the run resolved something');
  eq(hearerBand.reduce((a, b) => a + b, 0), resolved, 'every resolution landed in a hearer band');
  eq(heatBand.reduce((a, b) => a + b, 0), resolved, 'every resolution landed in a heat band');
  ok(Object.keys(stressBand).every(k => k === '1' || k === '2'), 'stress is only ever 1 or 2');

  console.log('  attempts ' + attempts + ' | resolved ' + resolved + ' | blocked ' + blocked);
  console.log('  hearers  0:' + hearerBand[0] + '  1:' + hearerBand[1] + '  2:' + hearerBand[2] + '  3:' + hearerBand[3]);
  console.log('  heat     0:' + heatBand[0] + '  1:' + heatBand[1] + '  2:' + heatBand[2] + '  3:' + heatBand[3]);
  console.log('  stress   1:' + (stressBand[1] || 0) + '  2:' + (stressBand[2] || 0));
  console.log('  synagogue: heat 3 on ' + synagogueHeat3 + ' runs, top hearer band on ' + synagogueTop + ' runs');
}

/* ---- 12. stress application through act() ---- */
section('stress through play');

{
  const { OW: P } = loadApp(APP);
  P.act('pick-template', 'baruch');
  P.act('take-template', 'baruch');
  const ch = P.state.ch;
  const max = P.stressMax(ch);

  let spoke = 0;
  for (let i = 0; i < 60 && !P.stressState(ch).mustStepBack; i++) {
    P.act('city', 'athens');
    P.act('speak', 'house');
    spoke++;
    ok(ch.stress <= max, 'stress never exceeds the ceiling');
    ok(ch.stress >= 0, 'stress never goes negative');
  }
  ok(spoke > 0, 'the character spoke at least once');
  ok(P.stressState(ch).mustStepBack, 'speaking repeatedly reaches Overwhelmed');
  eq(ch.stress, max, 'Overwhelmed sits exactly at the ceiling');
  eq(ch.log.length, spoke, 'every scene was recorded in the chronicle');

  const stressAtWall = ch.stress;
  P.act('speak', 'house');
  eq(ch.stress, stressAtWall, 'an Overwhelmed character cannot speak again');
  eq(ch.log.length, spoke, 'and no scene was recorded');

  P.act('congregation');
  eq(ch.stress, 0, 'the congregation clears stress');
  ok(!P.stressState(ch).mustStepBack, 'and the character can speak again');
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
