# OWRPG — Handoff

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

### `app/oldworld.html` — player app, v0.2, 1,381 lines

Live and working:
- Title strike → letter intro → main menu
- Menu: Begin a chronicle / Continue (disabled without a save) / How to play / Settings / About
- Settings: language EN/JA, reading speed, motion toggle, erase-all-data
- **Character creator, two paths:**
  - Three written pre-builts (below)
  - Seven-step custom wizard: Name → Man/Woman → Jewish/Gentile → Background → Stats (27-pt) → Skills (2 free profs + Melee assignment) → Review
- **Character sheet:** stats with mods, Stress pips and ladder state, proficiencies with computed totals, background tags, languages, wealth
- **Quick-resolve Witness:** four cities × six venues, availability gating with stated reasons, fit shown before you commit, two rolls plus one consequence roll
- localStorage wrapped in a probe with in-memory fallback; Settings shows a banner when storage is blocked

**Pre-built characters:**

| Name | Sex | Origin | Background | Stats (STR/FIN/INT/WIL/CHA) |
|---|---|---|---|---|
| Baruch of Iconium | m | Jew | Leper | 9 / 11 / 14 / 15 / 14 |
| Zoticus of Ephesus | m | Gentile | Merchant | 10 / 13 / 14 / 12 / 15 |
| Nathan of Lydda | m | Jew | Former Pharisee | 10 / 10 / 15 / 14 / 14 |

`Former Pharisee` carries `originLock: 'jew'` — selecting Gentile in the wizard greys it out with the reason shown.

**Quick Witness mechanics as shipped:**
1. **A hearing** — Insight vs `10 + city.hostility − fit`
2. **Substance** — the venue's own skill vs `11 + city.hostility − floor(fit/2)`; always costs 1 Stress
3. Both landed → **Fruit** (Faith vs `13 + hostility`) for an extra hearer; either failed → **Exposure** (Resolve vs `10 + hostility`) which sets how much Heat lands

Venues: synagogue (men only, needs a synagogue, highest ceiling and highest heat), market (scales with city market strength, **+2 and quieter for women**), house-to-house (ceiling 1, near-zero heat), riverside place of prayer (**+2 for women**, needs a city without a synagogue), philosophers' porch, workshop. Cities: Iconium, Corinth, Philippi, Athens.

### `prototypes/witness_resolver.html` — **TABLED** by Mikey

The full-engine version of a Witness scene: Room (swing meter, −100..+100), Grip (opponent's hold), Heat (institutional attention), Patience (scene clock), plus Stress. Four opponent archetypes with distinct riposte behaviour (synagogue elder re-anchors only when you fail; Stoic sharpens; guild steward inflames; crowd has no spokesman). Actions: Reason / Cite Scripture / Testify / Yield Ground / Close. Live tuning panel over every constant.

Mikey's verdict: *"Definitely needs work. Let's table it."* Known tuning problems from the 2,400-scene run: the Street venue produces "nothing took" roughly three quarters of the time even played cautiously, the Guild hall seizes greedy players around 40% of the time, and the top outcome band ("a congregation is planted") is reached under 10% of the time even when pressing hard. **Do not resume tuning this without Mikey asking.** When it does resume, its three stats (Reasoning/Scripture/Bearing) need remapping onto the real ported skills (Persuasion/Scripture/Insight).

---

## 5. Test evidence — what is actually verified

All figures below are from tool output in the founding session, not estimates.

| Suite | Result |
|---|---|
| `node --check` on extracted script | SYNTAX OK (both files) |
| `tests/creatortest.js`, run 3× | **0 failures each run**; 5,400 witness resolutions |
| `tests/apptest.js` (router/i18n regression) | **0 failures** against the shipped file |
| `tests/wtest.js` (resolver Monte Carlo) | 2,400 scenes, **0 invariant failures, 0 NaN**, avg 9.1 exchanges/scene |
| LANG parity | en = 109 keys, ja = 109 keys |
| Ship parity | `diff -q` clean against `/mnt/user-data/outputs/` |

Specifically asserted in `creatortest.js`: all three pre-builts are exactly 27 points with every stat in 8–15; each has 4 proficiencies that resolve to `mod+2`; every template carries its background's granted profs; `stressMax = 6 + WIL mod`; **no woman can open the synagogue in any city**, the block carries a stated reason, and `witness()` refuses a blocked venue instead of rolling it; a woman out-fits a man in market and riverside; a Gentile out-fits worse than a Jew in the synagogue; the wizard rejects every incomplete step and emits a point-buy-legal character; save/load round-trips name, stats, and profs; hearers 0–3, heat 0–3, stress 1–2, no NaN in any DC, every d20 in range across all 5,400 runs.

### NOT verified — say so, don't paper over it
- **Nothing has been opened in a browser.** Every visual and feel judgment is Mikey's. The harnesses prove rules and rendering paths, not how the chisel reveal, lamp flicker, or letter cadence actually look.
- **Japanese prose is incomplete.** Chrome, labels, stat and skill names are translated. Background blurbs, city notes, and venue descriptions are **English-only**. The JA that exists was written by Claude and has **not been checked by a native reader** — notably `賜物` (gifts), `重荷` (Stress), `証し` (witness).
- No playtest at a real table has happened.

---

## 6. Known gaps and flagged concerns

1. **Synagogue balance.** In the 5,400-run spread, synagogue produced heat 3 on 512 runs against 167 runs reaching the top hearer band. It punishes more than it rewards right now. Mikey has *not* authorized tuning — he wants to feel it first.
2. **All three pre-builts are men.** The female venue path (market/riverside advantage) has no template exercising it. Mikey's original doc specified the Merchant and Leper as male, so this was followed rather than overridden.
3. **No GM app.** Not started.
4. **The Leper's original twist needed repair.** Mikey's design doc had him seek a famous healer and receive nothing. With a past-tense Messiah that seemed broken — but Mikey correctly noted that gifts of healing were distributed through the congregation, so an apostle or gifted brother laying hands with nothing happening is fully in-period. The twist stands. **Authorship care:** the non-healing must read as purpose, not as the brother's gift being weak or the leper's faith insufficient.

---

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
prototypes/witness_resolver.html  full Room/Grip/Heat engine — TABLED
tests/creatortest.js              rules layer: point-buy law, venue gating, 5,400-run Monte Carlo
tests/apptest.js                  router + i18n parity regression
tests/wtest.js                    resolver Monte Carlo (prototype only)
tests/x.sh                        extract last inline <script> → check.js + node --check
docs/ORIGINAL-CONCEPT.md          Mikey's founding design document, verbatim
DESIGN.md                         consolidated ruleset as built
HANDOFF.md                        this file
```

### Running the tests

```bash
./tests/x.sh app/oldworld.html          # SYNTAX OK
node tests/creatortest.js               # 0 failures, 5400 resolutions, TESTS DONE
FILE=app/oldworld.html node tests/apptest.js
node tests/wtest.js                     # needs check.js from the resolver; see header
```

The harnesses boot the real inline script inside a Node `vm` with a hand-rolled DOM stub and drive it. They are not jsdom — when a harness crashes on a DOM feature, the usual fix is **extend the stub**, not change the game. Same philosophy as the Dustward `three_stub.js`.

---

## 10. Suggested next moves

Not instructions — Mikey decides. In rough order of value:

1. **Get it in front of him in a browser.** Everything visual is unverified.
2. **Greenlight two more Backgrounds** (Freedwoman, Slave) — fixes the missing female template and adds the most distinctive constraint in the list.
3. **Build the gift system.** It is the thesis of the game (1 Cor 12) and is currently only a rule, not a mechanic.
4. **Wealth as a Check.**
5. **GM app** — port the NWRPG structure: encounter/scene tracker, a "cities and rooms" reference in place of a bestiary, quick roll.
6. **Road and Congregation phases.** Witness is the only phase with any mechanics; the other two are named and empty.
