# The Engineer's Legacy: mission state contract

> Phase 0 clarification (2026-11-29): the graph below is a target specification. Runtime session states are MENU, LOADING, EXPLORING, PAUSED, RESPAWNING and COMPLETED plus orthogonal journal/Quick Portfolio flags. Durable v2 facts and optional transient climb/rope already exist; reveal/workshop facts do not. Earlier browser checks passed; current Phase 0 evidence and remaining art/device acceptance are recorded in [PHASE0_BASELINE](PHASE0_BASELINE.md).

Status: complete target specification; the full eight-beat graph is not yet authoritative. Increment 1 adds Quick Portfolio as an orthogonal access mode. Increment 2 implements the journal/plank facts, 1.1-second bounded simulation clock, idempotent placement/assistance, recovery checkpoints and a versioned `engineers-legacy-v2` snapshot in `src/mission/progress.ts` and the game store. The snapshot currently covers journalRead, plankPlaced, plankAssisted, skillsRead, clockSolved and safe checkpoint; future physical alignment/reveal/workshop/balcony facts remain unimplemented. The current dialog cipher and hinged gate are retained. Browser/art acceptance for Increment 2 is pending.

## Separate three kinds of state

1. **Session mode:** MENU, PLAYING, PAUSED, READING, QUICK_PORTFOLIO, RECOVERING, GRAPHICS_UNAVAILABLE. The current GameState/journal fields already supply most of these. Q changes mode, not mission progress.
2. **Mission progress:** HARBOR, JOURNAL, STAIR_BLOCKED, WORKBENCH, CLOCK_ALIGNMENT, MECHANISM_REVEAL, WORKSHOP, BALCONY_COMPLETE. One mission and one mounted environment; these are beats, not levels.
3. **World facts:** journalRead, plankPlaced, skillsRead, alignment[3], puzzleSolved, puzzleAssisted, mechanismOpened, workshopEntered, artifactInspected[], balconyReached. Actors reconstruct from facts. Professional information accessibility is independent.

The fixed-step Rapier motor remains the sole owner of capsule displacement. Modal reading, sequence movement holds and recovery change allowed input; camera and animations never translate the capsule independently.

## Main transition table

| Current beat | Event | Required guard | Atomic effects | Next beat |
| --- | --- | --- | --- | --- |
| HARBOR | START_MISSION | Critical route assets ready, safe harbor spawn | Clear transient inputs; show non-blocking mission caption; establish harbor checkpoint | JOURNAL |
| JOURNAL | INSPECT_JOURNAL | Player grounded/in range; actual journal interaction | journalRead=true; append introduction entry; read overlay optional | STAIR_BLOCKED |
| JOURNAL | BYPASS_JOURNAL | Explicit assistance action | Record assisted discovery; make short entry available | STAIR_BLOCKED |
| STAIR_BLOCKED | PLACE_PLANK | In range; no placement active; correct source actor present | Begin 1.1 s placement; temporarily hold movement, keep look/Q/pause | STAIR_BLOCKED (placement substate) |
| STAIR_BLOCKED | PLANK_SETTLED | Placement complete and support endpoints validated | Set final plank transform + enable collider + plankPlaced=true together | WORKBENCH |
| STAIR_BLOCKED | BYPASS_PLANK | Explicit assistance | Use the same plank finalizer; no invisible crossing | WORKBENCH |
| WORKBENCH | INSPECT_WORKBENCH | Player at workbench on correct elevation | skillsRead=true; append skills entry; advance checkpoint after safe arrival | CLOCK_ALIGNMENT |
| WORKBENCH | BYPASS_WORKBENCH | Explicit assistance | Record assisted reveal; retain skills access | CLOCK_ALIGNMENT |
| CLOCK_ALIGNMENT | ROTATE_SYMBOL(index) | Targeted drum in range; index valid; interaction not in flight | Advance that drum one of three detents; update shared alignment; play optional click | CLOCK_ALIGNMENT |
| CLOCK_ALIGNMENT | SUBMIT_ALIGNMENT | Crank in range; no reveal already active | If incorrect: increment wrong-attempt count and offer next hint. If correct: puzzleSolved=true and start sequence once | MECHANISM_REVEAL on correct answer |
| CLOCK_ALIGNMENT | BYPASS_ALIGNMENT | Explicit assistance | puzzleAssisted=true; start the same sequence without claiming manual solve | MECHANISM_REVEAL |
| MECHANISM_REVEAL | SEQUENCE_TICK(dt) | Mode PLAYING; no reset; valid current clock | Drive gears, chains, dust, bell and doorway from bounded elapsed time | MECHANISM_REVEAL |
| MECHANISM_REVEAL | SKIP_SEQUENCE | Explicit skip or reduced-motion shortcut | Call one safe-open finalizer, stop transient emitters and settle sound | WORKSHOP |
| MECHANISM_REVEAL | DOOR_CLEAR | Final pose reached; opening clearance verified | mechanismOpened=true, door collider cleared, workshop checkpoint made safe | WORKSHOP |
| WORKSHOP | ENTER_WORKSHOP | Capsule crossed threshold with mechanismOpened | workshopEntered=true; register the three creation summaries | WORKSHOP |
| WORKSHOP | INSPECT_ARTIFACT(id) | In range; ID is Examly, Drowsiness or DealerDesk | Mark optional inspection; open that project's detail | WORKSHOP |
| WORKSHOP | REACH_BALCONY | workshopEntered; correct grounded balcony trigger | balconyReached=true; append contact entry; offer panorama/contact | BALCONY_COMPLETE |
| BALCONY_COMPLETE | CLOSE_CONTACT / CONTINUE | Explicit player input | Remain in world; allow revisiting and Quick Portfolio | BALCONY_COMPLETE |

Alignment order: Sun, Compass, Moon. Source of truth is the physical drum state; accessible equivalent controls dispatch the same ROTATE/SUBMIT events. Visiting a journal tab, entering Quick Portfolio or loading an old unlocked-page cache must never synthesize a world solve.

## Orthogonal mode transitions

| Event | Behavior |
| --- | --- |
| OPEN_QUICK / Q | Save prior context, release pointer lock, clear held input, pause motor/sequence clock. Display all professional sections, irrespective of beat or WebGL. No mission facts change. |
| CLOSE_QUICK | Restore prior context. Return focus to the native journal/pause dialog or canvas as appropriate. Never request pointer lock without a new user gesture. |
| OPEN_ENTRY / J | Pause locomotion and release pointer lock; keep the world mounted. Entry content depends on discovered facts, while Quick Portfolio remains unrestricted. |
| PAUSE / Escape / blur | Clear input, release lock, freeze placement/sequence elapsed time and attenuate audio. No facts/checkpoints reset. |
| RESUME | Restore allowed input; click-to-capture remains explicit. Timelines resume from their saved elapsed time. |
| FALL / R | Recover through the existing capsule teleport path to the latest safe checkpoint. Keep plank, solve and opened-door facts. Do not replay the whole mission or cinematic. |
| GRAPHICS_FAILURE | Keep Quick Portfolio available outside the game error boundary. Report the scene failure, retain progress, allow retry/reload. |
| NEW_EXPEDITION | Explicit reset action clears mission facts and journal discoveries, cancels actors/timers/audio and returns to harbor. Ordinary Start/Resume must not masquerade as reset. |

## Placement and reveal substates

Placement: IDLE -> LIFTING -> ALIGNING -> SETTLED. Only SETTLED publishes a walkable collider. A cancelled reset disposes the transient actor before recreating IDLE. Repeated E while LIFTING/ALIGNING is ignored, not queued into duplicate colliders.

Reveal: LATCH -> ENGAGING -> OPENING -> SAFE_OPEN. Use one normalized sequence clock and authored overlap windows from GAME_DESIGN. The doorway remains blocking until enough actual clearance exists. A player cannot enter the swept volume early. SKIP and natural completion call the same idempotent finalizer. There must be exactly one completion event and one resulting checkpoint.

Reduced motion changes presentation, not the required facts. Muted audio never changes logic. Delta clamping prevents tab-resume jumps; pause must stop the timeline instead of letting wall-clock time advance off-screen.

## Progressive hint policy

Track active stuck time per beat. Hint level resets on entering a new beat; time does not advance in reading, pause, Quick Portfolio, recovery or hidden tabs. At 20 s: contextual direction. At 45 s or three wrong puzzle submissions: explicit actionable interpretation. Request Hint advances immediately. Bypass is discoverable from the start, without requiring failure or waiting for a timer. New hints are announced once and remain readable; do not spam an aria-live region every frame.

## Save contract and migration

Introduce a versioned `engineers-legacy-v2` snapshot in the state-machine increment. Persist validated facts, current safe checkpoint and durable beat completion on events, not every frame. Camera pose, held input, audio state and partially moved actors are transient. An interrupted placement restarts from a safe support or commits a validated settled plank. An interrupted reveal resumes safely or restores SAFE_OPEN; it must not leave a halfway-open collider and an advanced checkpoint.

Existing `forgotten-citadel-discoveries-v1` stores only unlocked page IDs. Preserve those readable entries, but do not infer plank placement, physical alignment, a completed stone door or inspected artifacts from them. Start the redesigned route at the harbor when only an old page cache exists. Keep a migration backup until the new snapshot is written successfully. Invalid/missing/future snapshots fall back to a safe harbor state and never suppress Quick Portfolio.

Normalize a corrupt snapshot to the last internally consistent prefix: a safe-open door requires either manual solve or explicit puzzle assistance; workshop entry requires an open door; balcony completion requires workshop entry. Unknown artifact IDs are ignored. Runtime progress flags and profession/project content remain separate; local storage is not security or access control.

## Required tests before the target graph becomes authoritative

- Accept every valid transition; reject out-of-range interactions, wrong elevations, unknown events and skipped guards.
- A quick read at every beat must preserve facts, checkpoint, sequence time and player location; closing restores context.
- Plank collision and visuals settle together; duplicate E and rapid pause/reset cannot create a second collider.
- Wrong symbol alignment does not open the stone door. Accessible controls and physical drums produce identical results.
- Natural finish, bypass, skip and reload all produce the same safe-open geometry, with one checkpoint update.
- Optional artifacts never gate the balcony. Contact remains instantly available in Quick Portfolio even on a fresh save or graphics failure.
- Simulate fall/recovery, reset during placement/reveal, audio-off, reduced motion, denied pointer lock, blocked storage, corrupt saves and asset failure.

Current increment verifies Quick Portfolio behavior against the existing mission store. Full eight-beat transition tests are a future implementation gate, not a claim about code already running.
