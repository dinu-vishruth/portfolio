<!-- Latest user revision: 2026-11-27 -->
# The Forgotten Citadel — implementation roadmap

## Approved product direction

On 2026-11-26 the user approved `design/concepts/portfolio-exploration-v2.png` and requested implementation. The portfolio is a continuous explorable 3D experience. All career details remain accessible through the same in-world journal. A separate portfolio mode or “View portfolio” exit is explicitly excluded. `design/approved-direction.json` is the current decision record and supersedes older Recruiter Mode plans.

## Latest user revision

First-person revision: the user cancelled the model request. The application now removes the visible explorer and its download, uses an eye-height camera with pointer lock/drag look, retains discovery locks, adds a real missing-plank jump and a cipher-operated physical summit gate, and offers original synthesized ambience/foley. The environment includes trellised vines and weathered tower standards. "Inspired by Uncharted" is visible. Older third-person/model-acquisition notes below are historical and superseded. First-person framing replaces third-person reference shots.


The user chose to unlock portfolio details through challenges and reaffirmed portfolio-exploration-v2.png as the exact target. Story requires the harbor notebook; skills require the rooftop notebook; projects require the clock cipher; contact requires earlier discoveries and the summit. Progress saves locally. Native journal tabs show locked clues until discovery. First-person notebook inspection and reference-style Skills/Projects headings are implemented. The earlier Nathan Drake request was cancelled; its sourcing history remains in design/character-sourcing.json. Current visuals remain an approximation, not a completed reference match.

## Implemented

| Area | Current behavior |
| --- | --- |
| Movement | Existing capsule tuning, jump/sprint, real bridge gap and clockwork gate, smooth stair proxies, checkpoint recovery |
| Arrival | Live 3D scene behind identity/introduction, Explore my work and Read my story |
| Skills | Three sourced technology groups in the journal and at the rooftop notebook |
| Projects | Two project entries, live demos, architecture summaries, expandable case studies, tower notebook |
| Contact | Email, working resume download, GitHub, LinkedIn and summit panorama overlay |
| Access | Ordered discovery unlocks, locked clues, locally saved pages, native focus-managed journal, keyboard shortcuts |
| Environment | Original textured Blender environment, coastal architecture, paving, shutters, timber, foliage, water/sky and tower clock |
| Viewpoint | First-person eye-height camera, pointer lock and drag fallback; no visible avatar or model download |
| Authoring | Packed `.blend`, repeatable code → Blender → GLB pipeline, Meshopt/WebP, local decoder |
| Validation | 34 core/geometry/lifecycle/discovery/real Rapier tests, compressed explorer validation, strict production build; separate headless Chrome checks and screenshots |

The original portfolio files remain unchanged. The original movement lab remains in technical settings. No production routing or hosting change was made.

## Remaining work against the same reference

Current baseline: 34 tests and production build pass. The full first-person browser route passes with pointer lock and sound startup, no avatar download, zero application console errors, and verified save/reload/reset. Review captures: `design/review/first-person-pass/`. Character acquisition is closed at the user's request.

Latest validation: 31 tests and the strict production build pass. The full browser discovery route passes with zero application console errors, including wrong/correct cipher answers, save/reload and the explicit expedition reset. Review captures are in `design/review/discovery-pass/`. Character sourcing remains blocked on an actual usable rigged file; this work does not constitute the requested exact visual match.

2026-11-27: reviewed the approved board against actual arrival, exploration and summit screenshots. Closed the open roof gables, added near-view roof seams and branching harbor ivy, and joined background house foundations with coastal headlands. Regenerated the editable Blender source and optimized runtime GLBs. All 26 tests, the production build and the full Chrome keyboard route passed; desktop and portrait arrival plus summit screenshots were visually reviewed. Character anatomy/animation and the broad, sparse composition remain the largest visual gaps. Continue the next art pass there, using the same approved board. The original portfolio remains unchanged and no hosting changes were made.

2026-11-27, character follow-up: refined torso shaping, rolled sleeves and exposed forearms, layered hair and a tapered backpack with flap, seams and clasps. Idle now has a relaxed arm pose; locomotion adds torso counter-rotation and foot roll, and Walk explicitly samples its closing pose. Added a harbor doorway awning with a real overhead collider, including safe-jump regression coverage. Physics tests and Blender collision references now support the canopy's rotation. The compressed explorer validator checks all five clips, normalized weights and loop closure. This remains a stylized procedural explorer; realistic anatomy, cloth and animation still need further work. Before screenshots and exported-animation evidence are in `design/review/character-pass/`.

1. Review the actual browser screenshots and playthrough against the approved concept. Further art work should improve materials, architectural detailing, explorer anatomy/animation and camera framing without introducing a new visual direction.
2. Implement assisted climb/swing only if the compact route calls for it; preserve one movement owner, reliable interruption/recovery and readable portfolio interactions.
3. Validate on real desktop GPUs and touch devices. Measure cold transfer, frame times, texture memory and quality presets; headless software rendering is not a performance baseline.
4. Add optional original/licensed sound, subtle camera handoffs or persistence only when useful to the portfolio experience.
5. Verify any additional credentials, screenshots and project repository URLs before adding them.
6. Establish intentional source tracking and release hosting when requested. No automatic new Site or deployment is part of this local implementation.

Avoid new features, world expansion, gated information, combat, generic game objectives and extra visual concepts. Keep using the approved board and saved product requirements to limit rework.
