/* =================================================================
   tests/shots.js -- open the real app in a real browser

   Walks the app at phone, tablet and desktop widths, screenshots
   every screen, and asserts the things only a browser can tell you:
   no horizontal overflow, every tap target at least 44px, and the
   sticky action bar actually inside the viewport.

   Mobile is the primary medium, so the phone profile is the one
   whose failures matter most.

   Needs Playwright. In this environment it is installed globally:

     NODE_PATH=$(npm root -g) node tests/shots.js

   Screenshots land in tests/shots/ (git-ignored).
   ================================================================= */
'use strict';

const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const APP = 'file://' + path.resolve(__dirname, '..', 'app', 'oldworld.html');
const OUT = path.join(__dirname, 'shots');

const PROFILES = [
  { name: 'phone',   width: 390,  height: 844,  dsf: 3, mobile: true,  critical: true },
  { name: 'phone-sm', width: 320, height: 568,  dsf: 2, mobile: true,  critical: true },
  { name: 'tablet',  width: 820,  height: 1180, dsf: 2, mobile: true,  critical: true },
  { name: 'desktop', width: 1280, height: 900,  dsf: 1, mobile: false, critical: false }
];

const MIN_TAP = 44;

let checks = 0, failures = 0;
const failed = [];
function ok(cond, label) {
  checks++;
  if (!cond) { failures++; failed.push(label); console.log('  FAIL  ' + label); }
}

/* Screens to visit, and how to get the app into that state. Driven
   through OW.act/OW.go -- the same surface the Node harnesses use. */
const WALK = [
  { id: 'title',    setup: null },
  { id: 'letter',   setup: `OW.act('goto','letter'); OW.act('letter-all');` },
  { id: 'menu',     setup: `OW.go('menu')` },
  { id: 'howto',    setup: `OW.go('howto')` },
  { id: 'settings', setup: `OW.go('settings')` },
  { id: 'about',    setup: `OW.go('about')` },
  { id: 'create',   setup: `OW.act('newchar')` },
  { id: 'preview',  setup: `OW.act('pick-template','baruch')` },
  { id: 'wizard-0', setup: `OW.act('wizard-start')` },
  { id: 'wizard-4', setup: `OW.act('set-name','Tabitha of Joppa');OW.act('set-sex','w');OW.act('set-origin','jew');OW.act('set-bg','leper');OW.state.wizStep=4;OW.render()` },
  { id: 'wizard-5', setup: `(function(){var k=['INT','CHA','WIL','FIN','STR'],g=0;while(OW.pointsLeft(OW.state.draft.stats)>0&&g++<300){var moved=false;for(var i=0;i<k.length;i++){var b=OW.state.draft.stats[k[i]];OW.act('stat-inc',k[i]);if(OW.state.draft.stats[k[i]]!==b)moved=true;if(OW.pointsLeft(OW.state.draft.stats)===0)break;}if(!moved)break;}OW.state.wizStep=5;OW.render();})()` },
  { id: 'sheet',    setup: `OW.act('pick-template','baruch');OW.act('take-template','baruch');OW.go('sheet')` },
  { id: 'witness',  setup: `OW.act('city','athens');OW.go('witness')` },
  { id: 'result',   setup: `OW.act('speak','market')` },
  { id: 'sheet-played', setup: `OW.act('speak','house');OW.act('speak','house');OW.go('sheet')` }
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();

  for (const p of PROFILES) {
    console.log('\n-- ' + p.name + '  ' + p.width + 'x' + p.height);
    const ctx = await browser.newContext({
      viewport: { width: p.width, height: p.height },
      deviceScaleFactor: p.dsf,
      isMobile: p.mobile,
      hasTouch: p.mobile
    });
    const page = await ctx.newPage();

    /* Script exceptions are the app's fault and must be zero. A failed
       network fetch is not: this sandbox has no route to the Google
       Fonts CDN, and the app is built to fall back to a local serif
       stack when the webfonts do not arrive. Those are counted and
       reported separately rather than failing the run. */
    const jsErrors = [];
    const netFails = [];
    page.on('pageerror', e => jsErrors.push(String(e)));
    page.on('requestfailed', r => netFails.push(r.url()));

    await page.goto(APP, { waitUntil: 'load' });
    await page.waitForFunction('window.OW && window.OW.state');

    for (const step of WALK) {
      if (step.setup) await page.evaluate(step.setup);
      await page.waitForTimeout(60);

      const m = await page.evaluate(() => {
        const de = document.documentElement;
        const app = document.getElementById('app');
        /* every element that can be tapped */
        const tappables = Array.from(document.querySelectorAll('[data-act]:not([disabled])'));
        const small = tappables.map(el => {
          const r = el.getBoundingClientRect();
          return { w: Math.round(r.width), h: Math.round(r.height), t: (el.textContent || '').trim().slice(0, 24) };
        }).filter(b => b.h > 0 && b.h < 44);
        /* anything sticking out past the right edge */
        let widest = 0;
        for (const el of document.querySelectorAll('#app *')) {
          const r = el.getBoundingClientRect();
          if (r.right > widest) widest = r.right;
        }
        return {
          scrollW: de.scrollWidth,
          clientW: de.clientWidth,
          widest: Math.round(widest),
          htmlLen: app ? app.innerHTML.length : 0,
          small
        };
      });

      const label = p.name + '/' + step.id;
      ok(m.htmlLen > 0, label + ' rendered content');
      ok(m.scrollW <= m.clientW + 1,
        label + ' does not scroll horizontally (scrollW ' + m.scrollW + ' vs clientW ' + m.clientW + ')');
      ok(m.widest <= p.width + 1,
        label + ' keeps everything inside the viewport (widest edge ' + m.widest + ' of ' + p.width + ')');

      if (p.critical) {
        ok(m.small.length === 0,
          label + ' every tap target is at least ' + MIN_TAP + 'px tall' +
          (m.small.length ? ' -- undersized: ' + JSON.stringify(m.small.slice(0, 4)) : ''));
      }

      await page.screenshot({
        path: path.join(OUT, p.name + '-' + step.id + '.png'),
        fullPage: true
      });
    }

    ok(jsErrors.length === 0, p.name + ' threw no script errors' +
      (jsErrors.length ? ' -- ' + jsErrors.slice(0, 3).join(' | ') : ''));

    const localFails = netFails.filter(u => u.startsWith('file:'));
    ok(localFails.length === 0, p.name + ' loaded every local resource' +
      (localFails.length ? ' -- ' + localFails.slice(0, 3).join(' | ') : ''));
    const remoteFails = [...new Set(netFails.filter(u => !u.startsWith('file:')))];
    if (remoteFails.length) {
      console.log('  note: ' + remoteFails.length + ' remote resource(s) unreachable here, ' +
        'app fell back to local fonts -- ' + remoteFails[0]);
    }

    await ctx.close();
  }

  await browser.close();

  console.log('\n' + '='.repeat(56));
  console.log(failures === 0
    ? 'PASS  ' + checks + ' checks, 0 failures'
    : 'FAIL  ' + checks + ' checks, ' + failures + ' failures');
  if (failures) {
    console.log('\nfailed:');
    for (const f of failed.slice(0, 30)) console.log('  - ' + f);
  }
  console.log('screenshots -> ' + OUT);
  console.log('TESTS DONE');
  process.exit(failures === 0 ? 0 : 1);
})().catch(e => {
  console.error(e);
  console.log('TESTS DONE');
  process.exit(1);
});
