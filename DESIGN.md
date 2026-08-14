# OWRPG — Ruleset as built

*Describes what is **implemented** in `app/oldworld.html` v0.2. Design intent that is not yet code lives in `HANDOFF.md` §7. Keep this file in sync with the code — if they disagree, the code is the truth and this file is a bug.*

---

## Stats

Five, ported from NWRPG unchanged.

| Key | Name | Governs |
|---|---|---|
| STR | Strength | carrying, hauling, holding on |
| FIN | Finesse | hands, footing, quiet work |
| INT | Intellect | letters, memory, argument |
| WIL | Will | nerve, faith, what you can carry |
| CHA | Charisma | bearing, warmth, a room's ear |

- Point buy: **27 points**, all stats start at **8**, hard range **8–15**
- Cost curve: `8:0  9:1  10:2  11:3  12:4  13:5  14:7  15:9`
- `mod = floor((stat − 10) / 2)`

## Stress

The only track. There is no HP.

- `stressMax = 6 + mod(WIL)`
- Ladder — Stress never penalises your math, it widens catastrophe:

| State | Trigger | Effect |
|---|---|---|
| Steady | below `max − 2` | none |
| Shaken | `max − 2` | critical failure on 1–2 |
| Rattled | `max − 1` | critical failure on 1–3, Will saves come hard |
| Overwhelmed | at `max` | must step back from the scene |

At Overwhelmed the app refuses to open a Witness scene until Stress is cleared in Congregation.

**Faith is not this bar.** Faith sets the ceiling and gates recovery; it moves over an arc, awarded by the GM, never within a scene.

## Skills

Twenty, hung off the five stats. Proficiency is **+2**. Total = `mod(governing stat) + 2 if proficient`.

| Stat | Skills |
|---|---|
| STR | Athletics, Might, Endurance, Brawl |
| FIN | Stealth, Sleight, Reflex, Ranged |
| INT | **Scripture**, Investigation, **Craft**, Nature |
| WIL | Resolve, Perception, Faith |
| CHA | Persuasion, Deception, Performance, Insight |
| — | **Melee** — assigned to STR *or* FIN at creation, appears under that stat only |

Renames from NWRPG: `Lore → Scripture`, `Tinkering → Craft`. `Marksmanship` remains dropped.

## Character creation

Four layers plus stats and skills.

1. **Name**
2. **Sex** — Man or Woman. Mechanically live: see Witness venues.
3. **Origin** — Jewish or Gentile.
4. **Background** — grants 2 proficiencies, a wealth tier, and narrative tags. May carry an `originLock`.
5. **Stats** — 27-point buy.
6. **Skills** — 2 free proficiencies (background already gave 2, total 4) + Melee assignment.
7. **Review.**

Languages are derived from Origin: Jewish → Aramaic mastered, Hebrew familiar. Gentile → Koine Greek mastered. Templates override with their own sets.

### Backgrounds implemented

| Background | Wealth | Grants | Lock |
|---|---|---|---|
| Leper | Destitute | Endurance, Faith | — |
| Traveling merchant | Rich | Persuasion, Insight | — |
| Former Pharisee | Modest | Scripture, Investigation | Jewish only |

Wealth tiers exist as a display tag: Destitute / Poor / Modest / Comfortable / Rich. **Wealth-as-a-Check is designed but not implemented.**

## Witness — quick resolve

The default mode. Two rolls decide it, one more decides what it cost.

1. **A hearing** — Insight vs `10 + city.hostility − fit`
2. **Substance** — the venue's own skill vs `11 + city.hostility − floor(fit / 2)`. **Always costs 1 Stress**, pass or fail — testifying costs you something every time.
3. Branch:
   - **Both landed** → **Fruit** (Faith vs `13 + hostility`). Hearers = 1, +1 if Substance beat its DC by 5 or more, +1 on a natural 20, +1 if Fruit lands, capped at the venue ceiling. Hitting the ceiling adds the venue's base Heat — **winning loudly is still noticed.**
   - **Either failed** → **Exposure** (Resolve vs `10 + hostility`). Heat = venue base + 1 if Exposure failed + 1 if Substance failed, +1 more on a natural 1. A failed Exposure adds a second Stress.

Hearers and Heat are both clamped 0–3.

### Venues

| Venue | Skill | Base heat | Ceiling | Gate |
|---|---|---|---|---|
| The synagogue | Scripture | 2 | 3 | **Men only** — public teaching before an assembly. Needs a synagogue. |
| The marketplace | Persuasion | 1 | 2 | open |
| House to house | Insight | 0 | 1 | open |
| Place of prayer by the river | Faith | 0 | 2 | needs a riverside |
| The philosophers' porch | Investigation | 0 | 2 | needs a school |
| The workshop | Craft | 1 | 2 | needs guild trade |

### Fit modifiers

Fit adjusts both DCs and is shown on the venue card, in plain language, before the player commits.

| Condition | Fit |
|---|---|
| Synagogue, Jewish | +2 |
| Synagogue, Gentile | **−4** |
| Synagogue, Former Pharisee | +2 |
| Marketplace | + city market strength (0–2) |
| Marketplace, woman | **+2** — quiet conversation over goods is not public teaching |
| Riverside, woman | **+2** — the women gathered there will hear a woman out |
| Porch, Gentile | +1 |
| Workshop, merchant | +2 |
| House to house, leper | −2 |
| Marketplace, leper | −2 |

### Cities

| City | Synagogue | Market | Porch | Riverside | Workshop | Hostility |
|---|---|---|---|---|---|---|
| Iconium | yes | 1 | — | — | — | 2 |
| Corinth | yes | 2 | — | — | yes | 1 |
| Philippi | **no** | 1 | — | yes | yes | 2 |
| Athens | yes | 2 | yes | — | — | 0 |

## The three phases

Witness is the only phase with real mechanics.

- **Road** — distance, weather, papers, bandits, shipwreck. Physical stats and Wealth answer here.
  **Named and empty.**
- **Witness** — above.
- **Congregation** — Stress clears, gifts get used on each other, assignments come, relationships
  form. Only the first clause is built: the sheet carries a **Return to the congregation** action
  that clears Stress to zero. It exists because Witness always costs Stress and nothing else
  releases it, so without this the app dead-ends at Overwhelmed. Everything else in this phase is
  unbuilt.

## The chronicle

Every resolved Witness scene is recorded on the character — city, venue, hearers, heat — and
persists with the save. Display only; nothing reads back from it yet. Heat does **not** accumulate
against a city, because `DESIGN.md` specifies no rule for what accumulated Heat would do.

## Presentation

Mobile-first. Phones and tablets are the primary medium; desktop is the widened case. The
stylesheet is written for a narrow touch screen and only relaxes upward, at 600px and 900px.
Every interactive target is at least 44px on its short side, text inputs sit at 17px so iOS does
not zoom on focus, and nothing depends on `:hover`. Verified down to 320px by `tests/shots.js`.

Typefaces are Marcellus SC, Spectral and IBM Plex Mono, **loaded from a CDN** — offline the app
falls back to a local serif stack and loses the visual identity. See `HANDOFF.md` §6.5; this is
an open decision.

## Gifts

Rule locked, mechanics unbuilt. One gift of the spirit per character. Player-chosen by default, GM-dealt as an optional toggle. **A gift can never be turned on its holder** — healing heals others, discernment reads others, tongues serve others. In a game with no combat this is the only structural pressure to need each other.
