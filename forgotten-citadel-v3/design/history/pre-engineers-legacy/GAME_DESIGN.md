> Current direction: first-person Uncharted-inspired exploration, with original assets and audio. The user cancelled model acquisition. Real jump/fall recovery and a cipher-operated gate are implemented; the older third-person presentation below is superseded.

> Latest user revision (2026-11-27): details now unlock through exploration and the clock cipher. The user requested Nathan Drake and reaffirmed the approved visual reference; model acquisition is still pending. Older planning statements below are historical where they conflict with this revision.

# The Forgotten Citadel — game design

## Creative contract

**Approved direction superseding earlier scope (2026-11-26):** the user approved `design/concepts/portfolio-exploration-v2.png` and requested its implementation. This is the portfolio itself, explored in a continuous 3D scene. About lives at arrival, Skills at the rooftop workshop, Projects in the clock tower, Contact at the summit. Every section is also available through the same field journal at any time. Remove the earlier separate Recruiter Mode / View portfolio route from future plans. Original Blender environment and character assets plus these interactions are now implemented; see README and `design/approved-direction.json`. The older milestone notes below remain historical context.

**Current implementation (2026-11-26):** Phase 2 harbor-to-summit blockout and the original movement lab are playable level options. The mission uses static stairs and a timber bridge as substitutes for the assisted traversal described below. Five ordered checkpoints, objective hints, gold route markers, completion and replay are implemented. Climbing, rope, cinematic handoffs, portfolio discoveries and final art/audio remain future phases. The user reviewed the physics; manual review of this new route is pending. See README.md for current tests/build evidence.

An original, realistic Mediterranean-inspired coastal adventure that introduces Dinuvishruth NV's professional journey through discoveries. It should eventually feel like a short playable cinematic mission, not a web page with a 3D backdrop. Inspiration is the presentation, vertical traversal and coastal atmosphere of Uncharted 4 Chapters 11 and 12; no characters, extracted assets/audio, exact environments or level geometry from that game are to be copied.

Target play time is two minutes, with a maximum of three minutes excluding optional portfolio reading. The route is linear and vertically progressive: one short street, two connected buildings, one building ascent, one rooftop run, one rope swing, one compact clock tower interior and one summit. The larger city, ocean and mountains are economical background scenery, not playable sprawl. Exclude combat, enemies, repeated climbs, complex puzzles, unnecessary walking and lengthy cutscenes.

## Mission beats (future phases)

| Stage and target time | Action and camera | Optional portfolio discovery |
| --- | --- | --- |
| 1. The Arrival, 0:00–0:20 | Very short golden-hour city establishing shot transitions smoothly behind the explorer. Walk a small street to an explorer's journal. | About, education, professional introduction |
| 2. The Ascent, 0:20–0:50 | Initiate assisted exterior climb across predefined stone ledges, timber, pipe and balcony anchors. Pull onto a roof; brief city reveal. | Skills, languages, frameworks, AI/backend capabilities |
| 3. The Leap of Faith, 0:50–1:15 | Short rooftop run, overhead grapple attachment, visible taut rope, guided pendulum arc, hanging pose, momentum and controlled landing at the tower. Context camera frames the ocean and height. | Verified major projects, architecture, challenges, technologies, screenshots, repository/live links. MCQ Generator/Examly naming must be confirmed. |
| 4. The Clockwork Chamber, 1:15–1:45 | Compact interior of gears, timber, ladder and platforms. One easy assisted moving-mechanism traversal; generous timing and safe recovery. | Verified certifications, achievements, technical experience and professional journey |
| 5. The Summit, 1:45–2:00 | Reach tower roof; slow orbit and pullback reveal city, ocean, mountains and sunset. Name/title appear. | Resume, email, GitHub, LinkedIn and opportunities |

Final message: **“Every discovery begins with curiosity. Every achievement begins with a challenge. My journey is just beginning.”**

Completion has a prominent **“Let's Build Something Together”** contact action, replay, and complete portfolio access. These actions are planned and are not shown as inactive controls in Phase 1.

## Interaction design

Discoveries open a relevant journal section while keeping the world visible. About, Skills, Projects and Contact are always available through J or the header, including before movement starts and when WebGL fails. Nothing is locked behind traversal. The native journal pauses movement, handles keyboard focus and closes with Escape/J. Career facts and project descriptions come from centralized verified content. Unestablished education, achievements and credentials are omitted; the original resume is downloadable. There is no separate Recruiter Mode or View portfolio exit.

Future desktop controls: WASD camera-relative locomotion; mouse camera; Shift sprint; Space jump; E interact/climb; Q grapple/release; J journal; Escape pause. Keep hints local to relevant anchors. Mobile later adds movement joystick, touch look, and contextual jump/interact/grapple controls with a responsive journal. Phase 1 only implements WASD, mouse **hold-and-drag** look, wheel distance, Shift, Space, R checkpoint reset, F3 diagnostics and Escape pause.

## Traversal design (planned, not implemented)

- **Climb:** typed anchors specify approach/alignment, position, facing, neighboring anchors and animation. Enter only in range with explicit intent. Blend hand/foot poses to authored ledges; assisted movement has one motor owner. Smooth pull-up ends on a verified platform, then returns locomotion control. Do not build a full procedural AAA solver.
- **Grapple:** authored takeoff/anchor/arc/release/landing points. Start with a controlled pendulum-like path with readable momentum, rope endpoints updated every frame and a suitable hanging pose. Release windows should be forgiving. Use moving camera composition rather than heavy shake. Physics rope simulation is optional later, after reliability.
- **Clockwork:** slow predictable gear/platform motion with assisted transition timing. No puzzle dependency. Validate standing-platform velocity and safe interruption separately from static ground.
- **Recovery:** each stage has a checkpoint, fast local respawn, and preserved discoveries. Never restart the entire mission for one missed jump. Avoid punitive precision and long loading pauses.

## Character and camera direction

An original Blender-authored explorer in practical clothing, boots and a backpack now uses a real armature/skinned mesh and Idle, Walk, Run, Jump and Fall clips. Three.js crossfades in-place animations from movement state; the capsule owns translation. Anatomy, clothing and animation remain candidates for further art refinement. Assisted climb/rope poses and IK are not implemented. The old procedural placeholder remains as historical source, not the active mission character.

The future camera uses an over-the-shoulder follow, bounded orbit/distance, collision clearance, authored climb/swing offsets and smoothly blended cutscene handoffs. Reduced-motion mode removes shake and limits or bypasses large camera moves while preserving gameplay. No violent snaps, excessive head bob, bloom or camera shaking. Phase 1 tests basic follow/orbit/clearance only; it has no cinematic opening or ending.

## Art and audio direction

The active environment uses original Blender geometry, generated sandstone/wood/terracotta/paving textures, approximate normal maps, shadows, sky/water shaders, coastal scenery and a detailed clock landmark. Meshopt geometry and embedded WebP keep the environment around 7.5 MB. The approved board remains the art target; this implementation does not claim the concept image's full photorealism. Further detailing, better anatomy/animation, scanned-quality materials, foliage and cinematic lighting should refine the same direction.

Later audio is optional coastal wind/waves, footsteps, rope/climbing, clockwork and subtle original/licensed ambience. Start only after user gesture, provide mute, and mix for quiet reading. No Uncharted music or extracted sounds. No audio assets are integrated in this phase.

## Phase 1 test-course design (implemented in source)

A 28 × 38 m raised slab with open south and outer side edges. Spawn is `(0, 1, 8)`, facing north (-Z). An obstacle wall immediately ahead tests collision. Four progressively higher surfaces to the left top out at 2.1 m; jump them to the green/gold upper terrace ring to save the second checkpoint. An L-shaped wall on the right tests orbit clearance. Low and tall boxes test jump obstruction. Labels identify each test; the ground grid provides motion/scale reference. The ocean-colored plane below is decorative and has no collider.

Walk south off the open edge to test gravity, fall state and recovery. Falling below -9 m returns to the most recent checkpoint. Manual reset uses R. This is a freely testable controller course, not the final mission layout or its timed progression. No artificial two-minute timer is applied to prototype testing.

Success means responsive consistent movement, readable feedback and reliable recovery. Art realism, cinematic polish and full mission duration cannot be evaluated from this milestone. See README.md for the manual checklist and unresolved execution limits.
