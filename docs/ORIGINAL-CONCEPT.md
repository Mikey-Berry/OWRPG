# Original concept document

*Mikey's founding design document, preserved verbatim as the seed of the project. Where later rulings in `HANDOFF.md` §2 contradict this, **the rulings win** — this file is history, not spec. Notable divergences are listed at the bottom.*

---

## 📜 Game Concept & Design Document: 1st-Century TTRPG (Old World RPG)

**Doc Purpose:** Master design reference and AI handoff prompt for system development, mechanics expansion, and content creation.

### 1. Project Overview & Vision

- **Working Titles:** Old World RPG, Common Era RPG (CE RPG), 1st C RPG.
- **Core Concept:** A narrative-first, historical/scriptural Tabletop Roleplaying Game set in the 1st century.
- **Target Audience / Vibe:** Suitable for story-focused gaming groups and family worship contexts. High narrative stakes, deep character development, and lower friction than heavy combat simulators.
- **Primary Inspiration:** 1 Corinthians Chapter 12 (spiritual gifts, varied roles within a community, and miraculous gifts of the early assembly).
- **Design Shift:** Pivoting away from the overly complex/unclear combat loops of New World RPG in favor of a grounded, historical setting where ideological and spiritual conflicts take center stage.

### 2. Core Game Loop & Conflict Systems

#### A. The "Debate & Reason" System (Verbal Conflict)

Traditional grid-based, lethal combat is replaced with a Narrative Encounter System.

- **Primary Conflict Loop:** Engaging with opponents (e.g. Pharisees, local leaders, philosophical critics) via debate.
- **Mechanic:** Players deploy Scripture References, Logical Points, and Reasoning Checks to persuade opponents or influence onlookers.
- **Effectiveness:** Well-reasoned arguments or relevant scripture cards/rolls deal "resolution damage" to the debate opponent's position.

#### B. Stress & Faith Threshold (Player "Health")

Instead of physical Hit Points (HP), character endurance is tracked through a Stress / Faith System (inspired by the Star Wars RPG strain/stress model).

- **Defeat Condition:** Players don't "die" in standard encounters; instead, their Faith Threshold or Mental Resolve is broken, causing them to become discouraged, silenced, or mentally knocked out of the encounter.
- **High Stakes:** Because physical death isn't the default fail state, non-lethal stakes feel higher and more meaningful (e.g. arrest, social exile, execution of contacts, or broken fellowship).

#### C. Physical Hazards & Physical Stats

- **Purpose:** Physical stats (like Strength) still exist, but are reserved for environmental hazards and survival checks rather than standard grid combat.
- **Use Cases:** Escaping a stoning attempt, sneaking past guards, fending off wild animals, surviving shipwrecks, or defending against bandit brawls.

### 3. Economic & Resource System

- **Narrative Wealth Tracker:** Replaces granular coin-by-coin bookkeeping with an abstract Wealth Pool / Checks System (ported from the Star Wars RPG framework).
- **Mechanical Function:** Characters with rich backgrounds make Wealth Checks to acquire resources, bribe officials, or secure transport.
- **Complication Mechanics:** Failing a Wealth Check triggers narrative setbacks rather than just "not having enough money" (e.g. family disputes flaring up, frozen assets, or extortion by local authorities).

### 4. Character Creation Framework

Characters are built using a 2-Layer Background System:

```
[Layer 1: Origin Alignment]
       ├── Jewish
       └── Gentile
           │
[Layer 2: Social Class / Background]
       ├── Traveling Merchant
       ├── Former Pharisee
       ├── Leper
       └── Artisan / Worker
```

#### Pre-Made Character Archetypes & Narrative Questlines

**1. The Leper**
- **Core Motivation:** Seeking physical healing and spiritual restoration.
- **Narrative Twist / Inciting Incident:** He tracks down a famous 1st-century healer who lays hands on him — but nothing physically happens.
- **Character Arc:** The journey transforms from seeking a quick physical cure into a profound test of faith, discovering why he wasn't healed and learning what spiritual lesson or community role he is meant to fulfill next.

**2. The Traveling Merchant**
- **Core Motivation:** Managing family fortune, commercial networks, and inheritance disputes.
- **Mechanics:** High initial access to the Narrative Wealth system and societal connections.
- **Character Arc:** As he follows the early assembly, he struggles with attachment to material possessions. His personal growth centers on sacrificial giving, while narrative failures trigger inheritance battles with estranged family members.

**3. The Former Pharisee (Saul/Paul Archetype)**
- **Core Motivation:** Navigating the loss of religious status, relearning scripture through the lens of faith, and bridging gaps between traditional legalism and grace.
- **Mechanics:** Bonus modifiers during scriptural/theological debate checks, but faces higher suspicion from traditional authorities and early believers alike.

### 5. Handoff Instructions for Downstream AI Assistants

> "You are acting as a TTRPG Game Designer working on 'Old World RPG' (a 1st-century narrative TTRPG based on the design document above). Use this document as your baseline context. Your job is to help expand the core mechanics, draft character sheets, write encounter scenarios, or refine the debate system based on these core parameters."

---

## Where the build diverged, and why

| Original | As built | Reason |
|---|---|---|
| "Resolution damage" to the opponent's position | You never move the opponent — you move **the room** behind him, and Heat measures what winning costs | If the players hold the correct doctrine, no debate can be lost, so damaging a position is theatre. Moving onlookers under a rising clock is a real decision. |
| Faith Threshold as the depleting health bar | **Stress** depletes; **Faith is the ceiling** and the recovery valve | "Run out of faith → knocked out" teaches that pressure drains faith. Wrong lesson for the audience. |
| Stress accrues from losing arguments | Stress is **spent** by testifying, plus critical failures | Makes it a resource you choose to pay, not a clock you lose to. |
| Leper as a Layer-2 social class | Leper is a Background **and** conceptually a condition | Mikey's ruling: ostracism *is* a social position; the archetype's value is being a logistics problem for the party. |
| Healer lays hands, nothing happens | **Kept** — the Messiah is past tense, but gifts of healing ran through the congregation, so a gifted brother laying hands with no result is in-period | Mikey corrected an early wrong call here. |
| Two layers (Origin, Background) | **Four** — Sex, Origin, Background, plus stats/skills | Public teaching is reserved to men, which makes sex mechanically load-bearing rather than cosmetic. |
| Artisan / Worker listed as a Background | Not built | Three backgrounds shipped; further ones await greenlight (`HANDOFF.md` §7.3). |
