# The Forgotten Citadel

> Phase 0 status (2026-11-29): the latest target is **2-3 minutes**. The older 3-5 minute schedule below is retained as a historical proposal, not an implemented or measured route. Plank repair and optional climbing/rope are implemented; physical drums, reveal, stone doorway, enclosed workshop and project artifacts are not. Current behavior: [ARCHITECTURE](../ARCHITECTURE.md); evidence: [PHASE0_BASELINE](PHASE0_BASELINE.md).

## The Engineer's Legacy

Design baseline: 2026-11-27. One continuous first-person mission. Target: 3-5 minutes for a first visit, excluding optional detailed case studies. This is a pacing target, not a measured completion time or an enforced minimum. This document supersedes earlier third-person and discovery-quota plans.

The player lands at an abandoned Mediterranean harbor seeking a hidden workshop. A journal identifies the engineer as Dinuvishruth NV. A repaired passage, a workbench, and a clock mechanism reveal how the engineer thinks. Three creations occupy the workshop. The final balcony provides a natural pause and contact information. Fictional journal framing is separate from verified professional facts.

## Experience pillars

- The tower is the navigational anchor, repeatedly framed through arches, shutters and rooflines. Light, sound and geometry guide the player; floating route rings and permanent discovery counters retire as the new route becomes readable.
- Progress comes from one contextual traversal interaction and one legible mechanical puzzle. Detailed reading is optional. There is no combat, inventory management, collectible quota, character model or additional playable district.
- The craftsmanship must be visible at arm's length: convincing masonry depth, worn edges, grounded props and mechanically connected moving parts matter more than world size.
- Quick Portfolio is available before starting and at any point through the header or Q. It includes all professional information without solving anything and returns to the exact prior gameplay context.

## Continuous route and proposed footprint

Coordinates use the existing Three.js world: +Y up, the harbor-to-tower route generally follows -Z. Coordinates below are layout proposals; only the present course is implemented. Preserve its roughly 65 m longitudinal envelope and the existing 0/4/8 m elevation structure.

| Space | Proposed bounds / floor | Composition and route |
| --- | --- | --- |
| Harbor landing | x -8..4, z 13..1 / y 0 | Clock face visible around x 3, z -58. Cargo and an angled facade compress the walking corridor to about 3 m without changing the large safe harbor floor initially. A lantern and notebook frame the first left turn. |
| Lantern journal pocket | around x -4.2, z 8 / y 0 | Bench, tied boat rope, weathered notebook, one warm lantern. The page introduces the engineer and points toward the workshop above. |
| Collapsed stair | x -8.4..-5.6, z 0..-12 / rises 0 to 4 | Reuse the staircase footprint. Remove a short middle section and its matching ramp collision. A nearby loose timber spans the missing section when placed. No jump precision is required. |
| Workbench terrace | x -10..-4, z -13..-20 / y 4 | Wind-sheltered niche: bench, sketches, calipers, drawers, repaired mechanisms. The clock tower is framed beyond the bench through a shallow arch. |
| Rooftop approach | z -20..-33 / y 4 | Retain the compact crossing connection. Restore the current broken bridge to a safe, continuous passage after the stair/plank sequence is validated. Avoid a second mandatory traversal tutorial. |
| Clock chamber | x -2..8, z -33..-38 / y 4 | An enclosed stone threshold with three waist-height symbol drums, the nearby inscription, meshing gears and chains leading into the concealed doorway. |
| Hidden workshop | x -1.2..7.2, z -39..-47.5 / y 4 | Reuse the volume now occupied by the central final staircase. Place three distinct artifact stations in alcoves; maintain a clear 1.8 m minimum circulation path. Ceiling around y 7.6, with an upper slab/balcony near y 8. |
| Balcony approach / balcony | stairs along east side near x 6; z -43..-53 / rises 4 to 8 | Reposition the final stair within the same envelope. Frame the coast through the exit arch; finish at the existing summit platform, with the clock tower at the edge of view. |

The hidden workshop is genuinely behind the revealed doorway. It must not be another outdoor desk or a UI-only destination. The landmark tower facade can remain in its present distant position while its lower approach is enclosed and articulated. Collision changes are derived from a shared layout manifest and validated independently of render meshes.

Leave a continuous stairwell void above the east-side ascent; never run the new ramp through a closed ceiling slab. Maintain at least 2.2 m clear headroom along the route centerline, including beneath arches and at both stair landings. The workshop dressing occupies alcoves outside that route.

## Mission beats and pacing

Nominal first-visit schedule totals 4:20. Individual beats can be faster; do not pad traversal or lock input to manufacture duration.

| Time | Beat | Player action / storytelling | Completion condition |
| --- | --- | --- | --- |
| 0:00-0:25 | Harbor arrival | Start at the landing, see the tower and follow the lantern into the journal pocket. A brief mission caption fades while control stays available. | Reach or inspect the journal; no unskippable establishing shot. |
| 0:25-0:55 | Abandoned journal | E reveals a short handwritten note and the real introduction. A signature supplies the identity. Close immediately or read more. | Journal inspected or explicit narrative bypass. |
| 0:55-1:30 | Collapsed stair | Find the obvious timber beside the break and use E to bridge it. The placement is a short world animation with a placement sound. | Plank reaches its final transform and its walkable collision is enabled. |
| 1:30-2:00 | Engineering workbench | Inspect a practical sketch and worn instruments. A short entry identifies AI/vision, application engineering and data/deployment skills. Detailed lists live in the journal. | Workbench inspected or explicit bypass. |
| 2:00-2:50 | Clock alignment | Read the physical inscription, target each drum and rotate with E. Align Sun, Compass, Moon, then use the nearby crank. | Correct physical alignment accepted, or the accessible mechanism bypass is used. |
| 2:50-2:58 | The mechanism wakes | See gears engage, chains move, dust fall, the bell swing/ring and the stone opening clear. Look remains under player control. | Safe-open doorway state reached. Sequence can be shortened or skipped. |
| 2:58-3:55 | Hidden workshop | Enter and recognize three creations. The path passes all three artifacts; detailed case studies are optional inspections. | Workshop entry and traversal toward the balcony. No requirement to inspect all artifacts. |
| 3:55-4:20 | Balcony / conclusion | Step into the sea view. Contact, resume and social actions are offered. The world remains available after closing the panel. | Enter balcony trigger from the workshop route. |

Playtest with at least five unfamiliar visitors. Record movement, puzzle, reading and assistance times separately. Target a first-visit median within 3-5 minutes and successful unassisted navigation for at least four of five; these are proposed acceptance criteria, not current results. Quick Portfolio should reveal a project or resume in two interactions or fewer.

## Contextual traversal: the plank

Use one E action beside the stair break, not a carry-and-aim mini-game. The timber is already nearby, leaned against the broken balustrade. Splinters and matching support marks communicate its purpose. An optional placement outline appears only within interaction range.

Proposed missing section: approximately z -5.4..-7.2 on the existing x -7 stair. A roughly 3 m long, 1.2 m wide timber bridges supports on either side. Exact endpoints must be tuned to the approved motor; collision proxies must avoid exposed end caps that snag the capsule. Preserve clear headroom and lateral recovery space.

Placement takes about 1.1 seconds: lift/rotate the world timber into its supports, contact sound, then enable the final static collider. During placement, suppress movement intent but retain look, pause and Q. Do not create a second owner of capsule translation. Completion and bypass use the same idempotent finalization action. The plank stays placed through falls, ordinary recovery and reloads in the future mission save.

A pre-placement checkpoint sits on solid ground before the break; a post-placement checkpoint follows the successful ascent. The player cannot walk across an invisible ramp before placement. Assistance can place the plank automatically; no timed jump or repeated failure is required.

## Physical Sun / Compass / Moon puzzle

Three bronze/stone drums are part of the chamber wall at comfortable first-person inspection height. Their hit targets are generous and named for keyboard, touch and screen-reader use. E on a targeted drum advances one of three notched orientations. A nearby crank submits the arrangement; correct alignment also gets clear visual feedback. Drums have real depth and rotate in the scene, not just in a modal dialog.

The environmental inscription reads: "First comes the light. Then the wayfinder. Last, the keeper of the night." Its three symbols reinforce the same order. The accessible journal transcription supplies equivalent information without relying on color or sound. Symbols keep consistent orientation and silhouette across model, inscription and UI.

Wrong submission produces a restrained detent/clunk and leaves control available. Do not reset correct drums or impose a penalty. Offer a useful hint after 20 active puzzle seconds, an explicit interpretation after 45 seconds or three wrong submissions, and a continuously available "Open the mechanism for me" assistance action. Pause, Quick Portfolio and detailed reading do not advance these timers. A first-time player can also request the next hint immediately.

The existing dialog cipher remains the functional baseline until the physical version passes. Then it becomes an accessible equivalent control surface bound to the same alignment state, not a separate solution path with different flags.

## Mechanical reveal: one coordinated 8-second sequence

| Sequence time | World response |
| --- | --- |
| 0.0-0.8 s | Crank latch releases; a small gear begins turning and the chain takes tension. Short metal contact. |
| 0.6-3.0 s | Coupled gears engage; adjacent angular speeds use opposite signs and radius ratios. Chain links circulate along plausible guides. |
| 1.2-3.6 s | A limited dust burst sheds from the doorway lintel; particles fade and settle without obscuring the player. |
| 2.0-4.5 s | Bell swings with damping and an original/licensed bell sound rings. Muted audio never blocks progress; visual feedback and a brief status caption remain. |
| 2.4-6.8 s | Stone doorway slides into a visible recess. Contact shadows and chamber light reveal its thickness. A warm shaft exposes the workshop beyond. |
| 6.8-8.0 s | Final latch settles; doorway collider clears only once the opening admits the capsule. Mechanism winds down and the workshop ambience emerges. |

All actors read one sequence clock. No independent setTimeout chains own mission completion. Pause freezes the clock, Q preserves it, reset cancels it, and skip calls one finalizer that sets all final transforms, collider state, sound tails and mission facts. Clamp long frame deltas; do not make a tab-switch jump produce unsafe half-open collision.

Author the stone leaf as an approximately 2.8 m wide, 2.7 m high, 0.35 m thick slab that rises about 3 m into a visible hoist pocket above the lintel. Guided chains and a counterweight explain the motion. Reserve the pocket in the tower volume rather than translating the slab through occupied workshop space. The final open position and the entire swept volume must be represented in collision/clearance tests.

Keep the player in first person with look available. A trigger boundary holds the player out of the moving stone's sweep; no crushing damage or physics explosion. Reduced motion removes shake and dense dust and allows a short dissolve to the safe-open state. This is an environmental event, not a lengthy cutscene or an orbit around a character.

## The three creations

| Artifact | Physical metaphor / short reveal | Optional professional inspection |
| --- | --- | --- |
| Examly | A precise question-card indexer with annotated study pages and a small brass indexing handle. A compact label links the object to turning material into practice. | Existing MCQ Generator, renamed Examly by explicit user confirmation. React/TypeScript, Flask and LLM providers; verified demo and repository. |
| Drowsiness Detection System | A watchkeeper's optical device, calibration card and hinged alert shutter. Its detail suggests observation and timely warning. | Existing browser vision project: facial landmarks, calibration and alerting. Preserve the established live URL; repository remains unverified. |
| DealerDesk | A supply ledger, indexed stock drawers and an order-routing mechanism. A few labeled parts support its operations theme. | User's DealerDesk repository documents Django/DRF, PostgreSQL, dealer ordering, grounded assistant tools and forecasting. No invented live demo or unverified performance claims. |

These are readable metaphors, not claims that the software is a historical machine. Each artifact shows its project name and a concise truthful summary. Only an explicit inspection opens detailed architecture or links. The user confirmed that Examly is the existing MCQ Generator on 2026-11-27. DealerDesk content is sourced from its repository README, not a reproduced backend audit.

## Environmental storytelling and art direction

Use material wear with a reason: salt and dark dampness near the waterline; hand polish on the crank; load damage at the stair; repair marks around supports; dust preserved in the sealed workshop. Ivy originates in cracks or planters and follows gravity/supports. Ropes terminate on cleats or structural points. Props carry a function and share believable scale.

The harbor uses restrained cool marine fill and a warm lantern. The workbench is shaded under an arch/awning. The clock chamber compresses the field of view with darker stone and a focused warm inscription. The hidden workshop has a single strong light direction and restrained practical lamps. The balcony opens the sky and horizon again. Keep readable contrast without globally flooding every wall with orange light.

Replace close-up box walls, repeated identical stones, faceted cliff silhouettes and thin primitive gear rings. Use a small modular stone kit with proper reveals, arch voussoirs, jamb thickness, roof eaves and roof tile silhouettes. Break repetition through material variation, edge geometry, dirt/decal masks and selective props, not by scattering hundreds of unrelated objects. Finish the harbor camera cone before expanding dressing farther down the route.

The mountain skyline is scenery. Use layered low-detail silhouettes and haze behind high-quality near-coast rock; no additional explorable town. Preserve the visible "Inspired by Uncharted" credit with original assets and audio.

## Accessibility, recovery and professional access

Quick Portfolio is independent of mission flags and rendering success. Opening it pauses movement and releases pointer lock; closing restores the previous menu, journal or paused/playing context without unlocking chapters or resetting checkpoints. All three projects and contact links are directly available there. A WebGL/asset failure must still leave it usable.

Every required puzzle has an explicit bypass. Assistance records that it was used but does not claim a manual solve. Reading all case studies is never a mission gate. Keyboard, pointer and touch share the same semantic interactions. Pause and Q remain available during short sequences. Reduced motion and optional audio are preserved; no essential clue is sound-only or color-only.

## Scope and implementation status

This is the complete target level design. Increment 1 implements the narrative opening, harbor note framing, correct three-project content and unrestricted Quick Portfolio. Existing geometry, bridge jump, dialog cipher and simple metal gate remain the live baseline for now. The collapsed stair, physical symbol drums, full mechanical reveal, stone door, enclosed workshop and artifact actors are subsequent tested increments listed in ROADMAP.md. No finished AAA art quality or 3-5 minute playtime is claimed by this document.
