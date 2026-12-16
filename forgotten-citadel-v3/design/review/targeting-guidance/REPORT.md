# Targeting and mission guidance — 2026-11-30

Continues the local mission interaction phase after the gate/prompt correctness
slice. The current level and its movement constants remain in use.

## Changes

World prompts and E now require the authored object aim point inside the current
camera view and a clear ray through the same fixed solid geometry as movement.
Viewport checks use current yaw, pitch, FOV and aspect, including portrait. The
aim points match the actual notebook, timber, wall and rope locations. Supporting
desks do not hide their own notebooks. The player's capsule, dynamic bodies,
sensors and decorative dressing are excluded from visibility queries; this is
solid-world visibility rather than pixel-level occlusion by foliage or props.

World prompt buttons and E call one activation handler that rechecks live state
and the expected target. Turning away, stepping out of range or moving behind a
solid obstruction invalidates a prompt. The accessible journal, Quick Portfolio
and automatic contact arrival retain their existing routes.

The required route is five beats: harbor notebook, stair repair, rooftop
workbench, clock passage and coastal balcony. Climb/mantle/rope is optional.
Short objectives replace persistent instruction paragraphs. **Need a hint?**
provides immediate help; two increasingly specific hints appear after 18 and 40
active seconds per beat. Reading, Q, pause, placement and inactive modes stop
that clock. New beats/replay reset it, and hints never grant progress. Hint
buttons support keyboard and pointer/touch input. The decorative route rings are
removed from the mission; movement-lab markers remain.

## Verification

- `npm.cmd test`: **68 pass** — 45 core/state/content/geometry/traversal/targeting/
  guidance checks and 23 real-Rapier cases. New cases cover view bounds,
  offscreen/blocked targets, stale prompt rejection, actual desk/wall/floor/gate
  rays, hint stages, inactive clocks, immediate requests and reset behavior.
- `npm.cmd run build`: strict TypeScript and production Vite pass. Existing
  large engine-chunk and Rapier initialization warnings remain.
- Full Chrome route: **PASS on Medium/normal motion and Low/reduced motion**,
  with zero application errors. [Medium result](medium-result.json),
  [Low result](low-result.json), [combined validation](result.json).
  The route now aims through actual pointer-drag input before interaction,
  rejects E while looking away, checks a centered notebook in portrait and
  requests hints without granting a discovery. It retains plank, high-route,
  clock, gate pause, save/reload/reset, Contact/resume and graphics-fallback checks.

Final evidence folders (V3-relative) are
`test-results/targeting-guidance/medium-pass/` and
`test-results/targeting-guidance/low-pass/`. Representative captures:
[objective and requested hint](../../../test-results/targeting-guidance/medium-pass/mission-guidance.png),
[portrait notebook targeting](../../../test-results/targeting-guidance/medium-pass/notebook-target-portrait.png),
[narrow climbing controls](../../../test-results/targeting-guidance/low-pass/climbing-mobile.png).
Low's immediate plank placement intentionally omits the animated placement
pause case (`plankPauseAndQuick: false`); the route itself passes.

The first Medium run passed harbor targeting/hints and placed the timber, then
its coarse route walker approached the narrow plank off-centre after the new
camera turns. The harness now aligns its view and centres the capsule with
short, fully braked strafe taps before crossing. No motor or collider dimension
was changed to accommodate automation. Subsequent native camera turns exposed
a separate harness defect: CDP represents negative zero outside the ordinary
`value` field. The reader dropped a north-facing yaw of `-0` as undefined, so
steering emitted no movement keys. The reader now decodes special numeric values.
The final route uses native pen pointer-drag events through the same canvas look
handler without toggling touch emulation, and verifies the final drag result
before returning. Earlier failed/aborted attempts remain in the `desktop*`,
`medium*` and `low*` evidence directories under `test-results/targeting-guidance/`.

The in-app Browser exposed no connections. Validation uses the existing isolated
headless Chrome harness and disposable profiles; native pen drag and portrait
resizing are not a real touch-device acceptance test. Automation duration includes deliberate waits and
is not a measurement of mission playtime.
The final Medium and Low runs executed concurrently on the same desktop GPU;
their diagnostic FPS samples are not controlled performance comparisons.

## Pacing acceptance still required

These are design allocations for a 135-second route, excluding optional detailed
reading, pause, and the optional high route. They are not observed timings or
artificial minimum delays.

| Required beat | Target allocation | Completion event |
| --- | --- | --- |
| Harbor notebook | 25 s | About discovered |
| Repair the stair | 25 s | Plank settled |
| Rooftop workbench | 20 s | Skills discovered |
| Clock passage | 45 s | Cipher solved and gate fully open |
| Coastal balcony | 20 s | Contact arrival |

Before marking the 2–3 minute pacing goal accepted, run fresh-save sessions with
unfamiliar desktop and real touch users. Record active time at each event,
navigation wrong turns, requested/timed hints and assistance; track optional
reading/high-route time separately. Confirm players can finish without the high
route, and that Quick Portfolio exposes any professional section within two
interactions. Report actual distributions and revise layout/hints from those
observations. No human/device acceptance is claimed here.

The next implementation stage is one visual reference area with coherent
materials and lighting. Physical drums/reveal/workshop, broad art work,
performance/device acceptance and release hosting remain future work.

## Preservation

The pre-change ZIP at
`backups/targeting-guidance/pre-change-20261130T132344.zip` (workspace-relative)
contains 70 source/test/script/document files and was read back successfully.
[preservation.json](preservation.json) verifies 37 protected legacy, public and
Blender files plus the lockfile against Phase 0 hashes. No dependency, Blender
export, public asset, legacy application or hosting configuration changed.
Work remains local; the existing archive recovery points and Git limitation
still apply.
