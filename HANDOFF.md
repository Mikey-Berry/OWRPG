# OWRPG — Handoff

> **Status note, 2026-08-14 — rebuilt from spec.**
> The player app, prototype and test suites described in §4, §5 and §9 below were written in
> the founding chat session and **never reached this repository**. The repo had no commits at
> all; the three design documents were the only surviving artifact. `app/oldworld.html` has
> been rebuilt from `DESIGN.md`, which pinned every number needed, and §4, §5, §6, §9 and §10
> now describe what is actually on disk. §1–§3, §7 and §8 are untouched — those are decisions
> and working preferences, not code.
>
> Two things did not come back. **The prose is new writing** — the original letter, blurbs and
> venue text are not recoverable, so they were written fresh. And the tabled resolver
> (`prototypes/witness_resolver.html`, `tests/wtest.js`) was **not** rebuilt: it was tabled by
> Mikey, and reconstructing a shelved prototype nobody asked for is not worth the file.
>
> One ruling was added after the rebuild started: **the app is now mobile-first.** Phones and
> tablets are the primary medium, desktop is the widened case.

*Written 2026-08-13 at the end of the founding session. Read this before touching anything. Author: Claude (chat), handing to Claude Code. Owner and final authority on every decision below: **Mikey**.*

---

## 1. What this is

**Old World RPG** (working title; also floated: *Common Era RPG*, *1st C RPG*). A narrative-first tabletop RPG set in the **Acts era, roughly 33–60 CE**. Built for story-focused groups and family worship use. Primary design inspiration is **1 Corinthians 12** — spiritual gifts distributed across a body, no member self-sufficient.

It is the **spiritual successor to New World RPG** (NWRPG), Mikey's earlier post-Armageddon TTRPG with a companion app pair. The pivot exists because NWRPG's combat loop was too complex and unclear. **Do not reintroduce a grid or a lethal combat loop.** Conflict here is ideological, social, and logistical; the stakes are arrest, exile, poverty, and broken fellowship, not hit points.

This repo currently holds the **player companion app**. A **GM app** is planned and not started — NWRPG shipped as a player/GM pair and Mikey confirmed he wants that structure again.

---

## 2. Locked decisions

Every item here was decided by Mikey in session. Do not relitigate without asking.

| Decision | Value |
|---|---|
| Era | Acts era, ~33–60 CE |
| The Messiah | **Historical, past tense.** Never an on-screen NPC. |
| PCs | Original congregation members. Not canonical figures. |
| Canonical figures | **Cameo only.** They assign, encourage, and complicate; they **never resolve a scene.** A figure who shows up and is right turns the players into an audience. |
| Deliverable | Single-file HTML companion apps, player + GM pair |
| Combat | None. No grid, no HP. |
| Health track | **Stress is the only track.** Faith is not a depleting bar — it is the *ceiling* on how much Stress you can carry, and it moves over an arc, never within a scene. |
| Session loop | **Road / Witness / Congregation** — three phases, each governed by a different stat family |
| Gifts | Player-**chosen** by default; GM-dealt is an optional toggle. **A gift can never be turned on its holder** (healing heals others, discernment reads others). This is the only thing forcing interdependence in a combatless game. |
| Sex | Mechanically real. **Public teaching before an assembly is reserved to men.** A woman's witness happens in the market, at the river, in doorways — in some cities the *stronger* position. |
| Jew / Gentile | Second layer. Mostly narrative tags, with light mechanical weight (synagogue access and reception). |
| Leper | A selectable Background **and** conceptually a condition. Mikey's ruling: ostracism *is* a social position, and a leper is a walking logistics problem for the party — that is the point of the archetype. |
| Witness resolution | **Two modes.** Quick-resolve (a few rolls) is the default and is what shipped. The full Room/Grip/Heat engine exists as a tabled prototype for when a scene deserves it. |
| Visual identity | Not NWRPG's pixel-JRPG. Basalt/limestone/Tyrian-purple/bronze, Marcellus SC + Spectral + IBM Plex Mono. "Authentic" over "campy." |
| Intro framing | A **letter read aloud to your room**, from Tryphon — a deliberately non-canonical sender, because a letter from Paul would resolve the scene and break the cameo rule. |

---

## 3. What ported from NWRPG, and what didn't

**Ported as-is:**
- Five stats: **STR / FIN / INT / WIL / CHA**
- **27-point buy** from a base of 8, standard cost curve (`8:0, 9:1, 10:2, 11:3, 12:4, 13:5, 14:7, 15:9`), range 8–15
- `mod = floor((stat − 10) / 2)`
- Proficiency = **+2**
- ~20-skill tree hung off the five stats, with **Melee** assigned to STR or FIN at creation
- `stressMax = 6 + WIL mod`
- The Stress ladder as **crit-fail expansion, not a math penalty**: Steady → Shaken (crit fail 1–2) → Rattled (1–3, Will saves hard) → Overwhelmed (must step back from the scene)
- **Familiarities** as a persistent learning record — languages matter far more here than in NWRPG (Aramaic, Koine Greek, Hebrew, Latin)
- Template-vs-custom creation with a step wizard
- "Background grants 2 proficiencies, you pick 2 more"
- Bilingual EN/JA throughout
- localStorage persistence, single file, no build step

**Deliberately dropped:**
- **HP and Defense** — no lethal combat means Stress is the only track
- **Classes** (Champion / Scout / Scholar / Shepherd / Envoy) — Background does that job now; both would be two class systems fighting

**Renamed inside the ported tree** (flagged for easy reversal):
- `Lore` → **`Scripture`** (it is the debate stat here)
- `Tinkering` → **`Craft`**
- `Marksmanship` — stays dropped, as in late NWRPG

---

## 4. Current state of the code

### `app/oldworld.html` — player app, v0.2, ~1,400 lines

Single file, no build step, `localStorage` persistence. Live and working:

- Title strike → letter intro (typewriter, pace-adjustable) → main menu
- Menu: Begin a chronicle / Continue (disabled until a character exists) / How to play / Settings / About
- Settings: language EN/JA, reading pace, motion toggle, erase-all-data behind a confirmation
- **Character creator, two paths:** three written pre-builts, or a seven-step custom wizard
  (Name → Man/Woman → Jewish/Gentile → Background → Stats 27-pt → Skills 2 free profs + Melee → Review)
- **Character sheet:** stats with mods, Stress pips and ladder state, proficiencies with computed
  totals, languages, background tags, wealth, and a chronicle log of scenes played
- **Quick-resolve Witness:** four cities × six venues, availability gating with stated reasons,
  fit shown in plain language before you commit, two rolls plus one consequence roll
- Storage wrapped in a probe with an in-memory fallback; a banner shows when storage is blocked

**Architecture note for whoever touches this next.** Rendering only ever builds an HTML string
and assigns it to `#app`; nothing queries into what it just rendered. Every interaction funnels
through one delegated handler into `act(name, arg)`. That is what lets the Node harnesses drive
real handler logic without simulating DOM events, and it is why the DOM stub needs no parser.
Keep it that way — if a screen starts reading back its own output, the harnesses lose their grip.

**Pre-built characters** (unchanged from the founding session):

| Name | Sex | Origin | Background | Stats (STR/FIN/INT/WIL/CHA) |
|---|---|---|---|---|
| Baruch of Iconium | m | Jew | Leper | 9 / 11 / 14 / 15 / 14 |
| Zoticus of Ephesus | m | Gentile | Merchant | 10 / 13 / 14 / 12 / 15 |
| Nathan of Lydda | m | Jew | Former Pharisee | 10 / 10 / 15 / 14 / 14 |

All three verified at exactly 27 points with four proficiencies each.
`Former Pharisee` carries `originLock: 'jew'`; selecting Gentile greys it out with the reason shown.

### Mobile-first layout

The stylesheet is written for a phone and only relaxes upward (breakpoints at 600px and 900px).
Held throughout, and asserted in `tests/shots.js`:

- every interactive target is at least 44px on its short side
- text inputs sit at 17px so iOS does not zoom on focus
- nothing depends on `:hover` — `:active` carries the touch feedback, hover is added back at ≥900px
- safe-area insets on all four edges; no horizontal scroll at any width down to 320px
- the Back/Next pair sticks to the bottom of the viewport **only** on screens where it is the
  primary action (letter, template preview, wizard, result). Browse screens keep a static footer
  rather than spend permanent screen height on a back button.
- the chronicle is a stacked list, not a table — four columns cannot hold their width on a phone

### One addition beyond strict v0.2

`DESIGN.md` scopes Congregation as named-and-empty, but Witness always costs Stress and nothing
cleared it, so the app dead-ended at Overwhelmed after a handful of scenes. The sheet now carries
a **Return to the congregation** action that clears Stress to zero — the one sentence `DESIGN.md`
already gives that phase, and nothing more. Overwhelmed correctly blocks further witnessing until
you use it. Flagged here because it is an addition, not parity.

### `prototypes/witness_resolver.html` — **TABLED, and not rebuilt**

The full Room/Grip/Heat engine. Mikey's verdict was *"Definitely needs work. Let's table it."*
Known tuning problems from the founding session's 2,400-scene run are recorded in git history of
this file's previous revision. **Do not resume this without Mikey asking.** When it does resume,
its three stats (Reasoning/Scripture/Bearing) need remapping onto the real ported skills
(Persuasion/Scripture/Insight).

## 5. Test evidence — what is actually verified

All figures below are from tool output in this session, not estimates. Every suite was run
three times per §8; every suite prints a `TESTS DONE` sentinel.

| Suite | Result |
|---|---|
| `./tests/x.sh app/oldworld.html` | SYNTAX OK |
| `node tests/creatortest.js` ×3 | **0 failures each run** (4,801 / 4,803 / 4,801 checks); 5,427 witness resolutions per run |
| `node tests/apptest.js` ×3 | **0 failures each run**, 1,131 checks |
| `node tests/shots.js` ×3 | **0 failures each run**, 233 checks across four viewports |
| LANG parity | en = 113 keys, ja = 113 keys; 92 distinct literal `T()` keys all resolve in both |

The check count varies by a couple between runs because the Monte Carlo emits a per-block
assertion whose count depends on the dice. That is expected, not flakiness.

Specifically asserted in `creatortest.js`: the full point-buy cost curve; all three pre-builts at
exactly 27 points with every stat in 8–15 and four proficiencies resolving to `mod+2`; every
template carrying its background's grants; `stressMax = 6 + WIL mod` and all four ladder
thresholds; the complete fit table value by value; **the sum of the plain-language fit reasons
shown on screen equals the modifier actually applied** (across every character × venue × city);
**no woman can open the synagogue in any city**, the block carries a stated reason, and
`witness()` refuses rather than rolling; a woman out-fits a man in market and riverside in all
four cities; a Gentile out-fits worse than a Jew in the synagogue; city facilities gate venues
exactly per the city table; the wizard rejects every incomplete step, refuses an origin-locked
background, refuses overspend, refuses a third free proficiency, and emits a point-buy-legal
character; save/load round-trips name, sex, origin, background, stats, profs, melee assignment,
languages, stress, chronicle and settings across two separate boots; blocked storage falls back
instead of throwing; and across 5,427 resolutions — hearers 0–3, heat 0–3, stress exactly 1 or 2,
exactly one consequence roll per scene, no hearers from a failed scene, no scene over its venue
ceiling, no NaN in any DC/bonus/total/fit, and every d20 within 1–20.

`apptest.js` additionally renders every screen and every wizard step in **both languages** and
asserts no throw and no `undefined`/`NaN`/`[object Object]`/`null` leaking into the page, that a
character name cannot inject markup, and that the router bounces character-less screens to the menu.

### Now verified that was not before
**It has been opened in a browser.** `tests/shots.js` drives headless Chromium through fifteen
app states at 320px, 390px, 820px and 1280px, asserting no horizontal overflow, no script errors,
and no tap target under 44px — and writes 60 screenshots per run to `tests/shots/`.

### NOT verified — say so, don't paper over it
- **The typography is unverified.** This sandbox has no route to the Google Fonts CDN, so every
  screenshot shows the *fallback* stack (Georgia), **not** Marcellus SC / Spectral / IBM Plex Mono.
  The intended visual identity has never actually been seen. See §6.5.
- **Layout is proven; feel is not.** The screenshots prove nothing overflows and everything is
  tappable. Whether the chisel reveal, the lamp flicker and the letter cadence *land* is Mikey's
  call and nobody else's.
- **Japanese prose is incomplete**, by the same deliberate scope as before: chrome, labels, stat
  and skill names are translated; background blurbs, city notes and venue descriptions are
  English-only. The JA that exists was written by Claude and has **not been checked by a native
  reader** — notably `賜物` (gifts), `重荷` (Stress), `証し` (witness).
- No playtest at a real table has happened.

## 6. Known gaps and flagged concerns

1. **Synagogue balance — the imbalance reproduced.** Across 5,427 resolutions the synagogue
   produced heat 3 on roughly 270 runs against roughly 95 runs reaching the top hearer band. That
   is the same shape the founding session reported: it punishes about three times more than it
   rewards. **Not tuned** — Mikey has not authorized tuning and wants to feel it first.
2. **All three pre-builts are men.** The female venue path (market/riverside advantage) is fully
   implemented and tested, but no template exercises it. Mikey's original doc specified the
   Merchant and Leper as male, so this was followed rather than overridden. The Freedwoman
   background in §7.3 would fix it.
3. **No GM app.** Not started.
4. **The Leper's twist** is written into Baruch's template blurb: hands laid on, nothing happened,
   belief intact and understanding gone. **Authorship care stands** — it must read as purpose,
   never as the brother's gift being weak or the leper's faith insufficient.
5. **The webfonts come from a CDN, and this is a real decision for a mobile-first app.**
   `app/oldworld.html` links Google Fonts. Online it renders in Marcellus SC / Spectral /
   IBM Plex Mono; offline — a phone in a hall with no signal, which is a realistic setting for
   this game — it silently falls back to Georgia and loses the visual identity entirely. Three
   options, Mikey's call:
   - **keep the link** (small file, needs one online load, cached after) — current behaviour
   - **embed the fonts as base64** (fully offline, exact identity, but the file goes from ~60KB
     to several hundred KB, and subsetting to the glyphs actually used would need a build step,
     which the project has deliberately avoided)
   - **pick typefaces that ship on iOS and Android** and drop the dependency
6. **Congregation stress-clear is an addition**, not v0.2 parity. See §4. It exists because the
   app otherwise dead-ends at Overwhelmed.

## 7. Open questions — Mikey has not ruled on these

Ask, don't assume:

1. **Vocabulary register.** The app currently says "congregation" and "assembly." Not settled whether this should use NWT terminology throughout (e.g. "congregation" over "church", divine name usage) or stay generic. **This is a doctrinal call and belongs to Mikey.**
2. **Do we port NWRPG's design reference doc** (Stress, phase economies, the Light/Dark narrative fuel pool, the 16-spell Signs/Wonders/Mighty Works ladder) as the baseline for gift mechanics, or start clean? Raised in session, never answered.
3. **Additional Backgrounds** — brainstormed and explicitly **not greenlit for code**:
   - **The Freedwoman** — manumitted, small workshop, legally free and socially nobody. Would fix the missing female template.
   - **The Slave of a Great House** — cannot travel, cannot choose, and is the only one who can get a message into a household the party can't approach. Immobility is a stronger constraint than any bonus; most mechanically distinctive item on the list.
   - **The Soldier** — auxiliary, not a citizen, oath-bound to a standard he no longer believes in. Makes physical stats and the Road phase matter.
   - **The Synagogue Ruler's Wife** — inside the institution by marriage, hears everything, can say none of it publicly. High Insight, zero venue access.
   - **The Scribe-for-hire** — literate labour; knows everyone's business, can forge a letter of introduction.
   - **The Ship's Pilot** — the Road phase in one character; enables moving the congregation between cities at all.

   Mikey's stated preference order if asked: Freedwoman and Slave first.
4. **Gift mechanics themselves** are unbuilt. The rule (chosen by default, never self-targeted, GM-dealt as a toggle) is locked; the actual gift list and mechanics are not.
5. **Wealth as a Check.** Locked in concept — narrative Wealth pool, failure triggers family/legal complications rather than "not enough money." Not implemented; `wealth` is currently a display tag only.

---

## 8. How Mikey wants to be worked with

Taken from his stated preferences and enforced across his projects:

- **Terse. No fluff, no throat-clearing, no process narration.** Get to the point.
- **Push back before yielding.** He wants a collaborator, not a yes-man. Say your piece, then defer to his call.
- **Audit before claiming.** Read the actual code with tools before asserting anything about it. He checks.
- **Report outcomes faithfully.** If tests fail, show the output. If a step was skipped, say so. If something is unverified, say that explicitly. When something is done and verified, state it plainly without hedging.
- **No speculative defensive code.** Before adding a guard, name the concrete code path that triggers it.
- **He plays and reacts.** Build it, ship it, let him feel it. Don't pre-tune things he hasn't played.
- **Don't narrate flavour text** — he prefers to discover written content in play.

### Testing conventions carried over from his other projects
- Every suite must print a **`TESTS DONE` sentinel**. Grep-based "zero failures" is insufficient — a silent crash otherwise registers as a pass.
- **Run new suites 3×.** RNG flakiness is real.
- **Suspect the test as hard as the code.** Roughly half of all test failures across his projects were test bugs. Two of the failures in the founding session were test bugs, not code bugs.
- **Patch scripts must grep-verify written output.** His patch scripts have printed OK without writing to disk before.
- **Save symmetry:** every persistent field must be both serialized and deserialized.

---

## 9. Repo layout

```
app/oldworld.html                 player companion, v0.2 — the live deliverable
tests/x.sh                        extract last inline <script> → check.js + node --check
tests/domstub.js                  hand-rolled DOM stub + vm loader, shared by the suites
tests/creatortest.js              rules layer: point-buy law, fit table, venue gating,
                                  wizard, save symmetry, 5,427-resolution Monte Carlo
tests/apptest.js                  router + i18n parity + escaping, both languages
tests/shots.js                    real Chromium walk at 4 viewports; overflow, tap
                                  targets, script errors, and screenshots
docs/ORIGINAL-CONCEPT.md          Mikey's founding design document, verbatim
DESIGN.md                         consolidated ruleset as built
HANDOFF.md                        this file
```

`check.js` and `tests/shots/` are generated and git-ignored.

### Running the tests

```bash
./tests/x.sh app/oldworld.html          # SYNTAX OK
node tests/creatortest.js               # 0 failures, 5,427 resolutions, TESTS DONE
node tests/apptest.js                   # 0 failures, TESTS DONE
FILE=app/oldworld.html node tests/apptest.js   # same, against an explicit file

# needs Playwright; installed globally in the dev container
NODE_PATH=$(npm root -g) node tests/shots.js   # 0 failures, screenshots -> tests/shots/
```

Run each suite **three times**. RNG flakiness is real.

The harnesses boot the real inline script inside a Node `vm` with a hand-rolled DOM stub and
drive it through `OW.act()` and `OW.go()` — the same functions the delegated click handler calls.
They are not jsdom. When a harness crashes on a DOM feature, the usual fix is **extend the stub**,
not change the game. Same philosophy as the Dustward `three_stub.js`.

## 10. Suggested next moves

Not instructions — Mikey decides. In rough order of value:

1. **Open it on your actual phone and react.** Layout and tap targets are proven by tooling;
   everything about how it *feels* is unverified and yours to judge.
2. **Rule on the webfont question** (§6.5). It is the one open item that changes the file's
   shape, and mobile-first makes offline behaviour matter more than it did.
3. **Greenlight two more Backgrounds** (Freedwoman, Slave) — fixes the missing female template
   and adds the most distinctive constraint on the list.
4. **Build the gift system.** It is the thesis of the game (1 Cor 12) and is still only a rule,
   not a mechanic.
5. **Wealth as a Check.**
6. **GM app** — port the NWRPG structure: encounter/scene tracker, a "cities and rooms" reference
   in place of a bestiary, quick roll.
7. **Road and Congregation phases.** Witness is still the only phase with real mechanics.
